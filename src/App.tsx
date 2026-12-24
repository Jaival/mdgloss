import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FileText, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsNarrow } from "@/hooks/use-mobile";
import { isSettingsShortcut, isTextEntry, isUndoShortcut } from "@/lib/keys";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
} from "@/components/ui/sidebar";
import { CommentPopover } from "./annotations/CommentPopover";
import { createHighlight, placeHighlights } from "./annotations/highlights";
import { HighlightToolbar } from "./annotations/HighlightToolbar";
import { NotesPanel } from "./annotations/NotesPanel";
import type { Highlight, HighlightColor } from "./annotations/types";
import { useAnnotations } from "./annotations/useAnnotations";
import { FileTree } from "./files/FileTree";
import { FocusChrome } from "./focus/FocusChrome";
import { focusKeyAction } from "./focus/keys";
import { useReaderMode, type ReaderMode } from "./focus/mode";
import { focusReader } from "./focus/reader";
import { countWords } from "./focus/reading";
import { reloadFile } from "./files/reload";
import { affectsTree, loadMarkdownTree, type TreeNode } from "./files/tree";
import { baseName } from "./fs/path";
import { Header } from "./header/Header";
import { MarginNotes } from "./margin/MarginNotes";
import { countNotes, extractHeadings, numbersOwnSections } from "./markdown/headings";
import { classifyLink, resolveImage } from "./markdown/links";
import { Markdown } from "./markdown/Markdown";
import type { LastOpen, Platform } from "./platform/types";
import { CommandPalette } from "./palette/CommandPalette";
import type { CommandId } from "./palette/items";
import { DocumentMasthead } from "./rail/DocumentMasthead";
import { GlossSpine } from "./rail/GlossSpine";
import { IconRail, type RailPane } from "./rail/IconRail";
import { RailSidebar } from "./rail/RailSidebar";
import { TitleBar } from "./titlebar/TitleBar";
import { UndoToast } from "./rail/UndoToast";
import { toSourceSelection, type SourceSelection } from "./selection/sourceSelection";
import { useFonts } from "./fonts/useFonts";
import { SettingsDialog } from "./settings/SettingsDialog";
import { Outline } from "./sidebar/Outline";
import { SidebarTabs } from "./sidebar/SidebarTabs";
import {
  useAccent,
  useLayout,
  useTextSize,
  useTheme,
  type TextSize,
  type ThemeSetting,
} from "./theme";
import { useUpdate } from "./updates";
import "./markdown/markdown.css";

/** How long the delete undo bar stays visible before dismissing itself. */
const UNDO_TIMEOUT_MS = 8000;

interface Workspace {
  /** Folder name, or the file name when a single file is open. */
  title: string;
  /** The opened folder; null when a single file is open. */
  root: string | null;
  tree: TreeNode[];
}

/** What the floating highlight toolbar or the comment popover is acting on. */
type Target =
  | { type: "selection"; selection: SourceSelection; anchor: Range }
  | {
      type: "highlight";
      id: string;
      anchor: HTMLElement;
      /** Opened with the keyboard, from the mark: the focus goes back there. */
      keyboard?: boolean;
    };

interface OpenDocument {
  path: string;
  content: string;
  /** Files found for the document's Obsidian embeds, keyed by the rendered img src. */
  embeds: Map<string, string>;
}

interface DeletedHighlight {
  docPath: string;
  highlight: Highlight;
}

/** Where the text in view starts: below the strip that focus mode has at the top. */
function visibleTop(reader: HTMLElement): number {
  const padding = parseFloat(getComputedStyle(reader).scrollPaddingTop) || 0;
  return reader.getBoundingClientRect().top + padding;
}

/** `platform` is fixed for the app's lifetime: the desktop app or the web demo. */
function App({ platform }: { platform: Platform }) {
  const { fs, annotationStore, allowImages, windowFrame } = platform;
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [doc, setDoc] = useState<OpenDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const theme = useTheme();
  const { accent, setAccent } = useAccent();
  const { layout, setLayout } = useLayout();
  const { textSize, setTextSize } = useTextSize();
  const fonts = useFonts();
  const { mode, setMode } = useReaderMode();
  const focus = mode === "focus";
  const isRail = layout === "rail";
  const isNarrow = useIsNarrow();
  const [railPane, setRailPane] = useState<RailPane>("files");
  const [railSidebarOpen, setRailSidebarOpen] = useState(true);
  /** Paths of the folders closed in the rail's tree, kept while the Files pane is away. */
  const [closedFolders, setClosedFolders] = useState<ReadonlySet<string>>(new Set());
  /** The narrow window's sidebar, a sheet over the text. Closed again whenever it can't show. */
  const [railSheetOpen, setRailSheetOpen] = useState(false);
  if (railSheetOpen && (!isNarrow || !isRail || focus)) setRailSheetOpen(false);
  const [colorFilter, setColorFilter] = useState<HighlightColor | "all">("all");
  const [marginTab, setMarginTab] = useState<"notes" | "orphans">("notes");
  /** Kept until the next delete or until another file opens, so Ctrl/Cmd+Z outlives the bar. */
  const [lastDeleted, setLastDeleted] = useState<DeletedHighlight | null>(null);
  const [undoBarShown, setUndoBarShown] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const appUpdate = useUpdate(platform.updates);
  const readerRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const [toolbar, setToolbar] = useState<Target | null>(null);
  const [commenting, setCommenting] = useState<Target | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  /** Where the focus goes when the highlights sheet closes; back to where it was when null. */
  const focusAfterSheet = useRef<"popover" | "reader" | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  /** The open file's path once it was deleted or moved on disk; its last version stays shown. */
  const [missingPath, setMissingPath] = useState<string | null>(null);
  const missing = doc !== null && missingPath === doc.path;
  /** False until the last session's files are shown, so the empty start isn't saved over them. */
  const [restored, setRestored] = useState(false);
  const annotations = useAnnotations(annotationStore, doc?.path ?? null);
  const { update } = annotations;

  const editing = toolbar ?? commenting;
  const activeId = editing?.type === "highlight" ? editing.id : null;
  const placement = useMemo(
    () => placeHighlights(doc?.content ?? "", doc ? annotations.highlights : []),
    [doc, annotations.highlights],
  );
  // Focus mode has nothing to show or clear a filter with, so it shows every highlight.
  const activeColorFilter =
    isRail &&
    !focus &&
    colorFilter !== "all" &&
    placement.placed.some((h) => h.color === colorFilter)
      ? colorFilter
      : "all";
  const activeMarginTab =
    isRail && marginTab === "orphans" && placement.orphaned.length > 0 ? "orphans" : "notes";

  const placed = useMemo(
    () =>
      placement.placed.map((h) => ({
        ...h,
        active: h.id === activeId || undefined,
        dimmed: (activeColorFilter !== "all" && h.color !== activeColorFilter) || undefined,
      })),
    [placement, activeId, activeColorFilter],
  );
  // The panel lists what the reader shows, in document order.
  const listed = useMemo(() => {
    const start = new Map(placed.map((h) => [h.id, h.start]));
    return annotations.highlights
      .filter((h) => start.has(h.id))
      .sort((a, b) => start.get(a.id)! - start.get(b.id)!);
  }, [placed, annotations.highlights]);
  const headings = useMemo(() => extractHeadings(doc?.content ?? ""), [doc?.content]);
  const numbered = isRail && !numbersOwnSections(headings);
  const words = useMemo(() => countWords(doc?.content ?? ""), [doc?.content]);
  const noteCounts = useMemo(
    () =>
      countNotes(
        headings,
        placement.placed.map((h) => h.start),
      ),
    [headings, placement],
  );

  const fileName = doc ? baseName(doc.path) : null;

  // The taskbar and the native title bar (macOS, Linux) show the open file too.
  useEffect(() => {
    void platform.setTitle(fileName ? `${fileName} — mdgloss` : "mdgloss");
  }, [platform, fileName]);

  // Start each newly opened file at the top.
  useEffect(() => {
    readerRef.current?.scrollTo(0, 0);
  }, [doc?.path]);

  // The keyboard scrolls the document from the start, and after a mode switch,
  // which removes the button that had the focus.
  useEffect(() => {
    if (doc?.path) focusReader(readerRef.current);
  }, [doc?.path, mode]);

  // The undo bar goes away on its own; the next delete starts its time again.
  useEffect(() => {
    if (!lastDeleted) return;
    const timer = window.setTimeout(() => setUndoBarShown(false), UNDO_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [lastDeleted]);

  // The comment box takes the focus, and with it the browser's selection. Keep
  // the text marked until the box closes. A browser without this API shows no mark.
  useEffect(() => {
    if (commenting?.type !== "selection" || !("highlights" in CSS)) return;
    CSS.highlights.set("commenting", new window.Highlight(commenting.anchor));
    return () => void CSS.highlights.delete("commenting");
  }, [commenting]);

  // Live reload: show the open file again when it changes on disk. The reader
  // keeps its scroll position and highlights are re-anchored on the new text.
  const docPath = doc?.path;
  useEffect(() => {
    if (!docPath) return;
    return fs.watch(docPath, async () => {
      const reload = await reloadFile(fs, docPath);
      // Keep showing the last version; say so if the file is gone.
      if (reload.type === "unreadable") return console.warn(`Could not reload ${docPath}`);
      if (reload.type === "missing") {
        setMissingPath(docPath);
        // No new highlights on a file that is gone.
        setToolbar((target) => (target?.type === "selection" ? null : target));
        return;
      }
      setMissingPath((path) => (path === docPath ? null : path));
      const { content } = reload;
      const embeds = await allowImages(docPath, content);
      setDoc((shown) =>
        shown?.path === docPath && shown.content !== content
          ? { path: docPath, content, embeds }
          : shown,
      );
      // A selection's offsets belong to the old text.
      setToolbar((target) => (target?.type === "selection" ? null : target));
    });
  }, [fs, allowImages, docPath]);

  // Files added, removed or renamed in the open folder update the tree.
  const root = workspace?.root;
  useEffect(() => {
    if (!root) return;
    return fs.watch(root, (event) => {
      if (event.kind === "modified" || !affectsTree(root, event.path)) return;
      loadMarkdownTree(fs, root).then(
        (tree) => setWorkspace((shown) => (shown?.root === root ? { ...shown, tree } : shown)),
        (e: unknown) => console.error(`Could not reload the tree for ${root}`, e),
      );
    });
  }, [fs, root]);

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function showFile(path: string) {
    const content = await fs.readFile(path);
    setDoc({ path, content, embeds: await allowImages(path, content) });
    setMissingPath(null);
    setToolbar(null);
    setColorFilter("all");
    setMarginTab("notes");
    setLastDeleted(null);
    setRailSheetOpen(false);
  }

  async function showSingleFile(path: string) {
    setWorkspace({
      title: baseName(path),
      root: null,
      tree: [{ kind: "file", name: baseName(path), path }],
    });
    await showFile(path);
  }

  async function showFolder(path: string) {
    setWorkspace({
      title: baseName(path),
      root: path,
      tree: await loadMarkdownTree(fs, path),
    });
    setDoc(null);
    setColorFilter("all");
    setMarginTab("notes");
    setLastDeleted(null);
  }

  const openFile = () =>
    run(async () => {
      const path = await platform.pickFile();
      if (path !== null) await showSingleFile(path);
    });

  const openFolder = () =>
    run(async () => {
      const path = await platform.pickFolder();
      if (path !== null) await showFolder(path);
    });

  // Show the folder and file that were open when the app last closed.
  const showLastOpen = useEffectEvent(async ({ folder, file }: LastOpen) => {
    if (folder) await showFolder(folder);
    if (file) await (folder ? showFile(file) : showSingleFile(file));
  });
  useEffect(() => {
    platform
      .restoreOpen()
      .then(showLastOpen)
      .catch((e: unknown) => console.warn("Could not reopen the last folder or file", e))
      .finally(() => setRestored(true));
  }, [platform]);

  useEffect(() => {
    if (!restored) return;
    platform
      .rememberOpen({ folder: root ?? null, file: docPath ?? null })
      .catch((e: unknown) => console.warn("Could not remember the open folder or file", e));
  }, [platform, restored, root, docPath]);

  function imageSrc(doc: OpenDocument, src: string): string {
    const embed = doc.embeds.get(src);
    if (embed) return platform.fileSrc(embed);
    const image = resolveImage(doc.path, src);
    return image.type === "file" ? platform.fileSrc(image.url) : image.url;
  }

  function followLink(docPath: string, href: string) {
    const target = classifyLink(docPath, href);
    switch (target.type) {
      case "anchor":
        document.getElementById(target.id)?.scrollIntoView();
        break;
      case "external":
        run(() => platform.openUrl(target.url));
        break;
      case "markdown":
        run(() => showFile(target.path));
        break;
      case "other":
        run(() => platform.reveal(target.path));
        break;
    }
  }

  /** Offers the toolbar for a new selection. A plain click is left to onReaderClick. */
  function onReaderMouseUp() {
    const article = articleRef.current;
    const selection = window.getSelection();
    if (
      !doc ||
      !article ||
      !annotations.editable ||
      missing ||
      !selection ||
      selection.rangeCount === 0
    )
      return;
    const range = selection.getRangeAt(0);
    if (range.collapsed) return;
    const mapped = toSourceSelection(range, article, doc.content);
    setToolbar(
      mapped ? { type: "selection", selection: mapped, anchor: range.cloneRange() } : null,
    );
  }

  /** The toolbar's target when an event is on a highlight that can be edited. */
  function markTarget(event: React.SyntheticEvent, keyboard: boolean): Target | null {
    const mark = (event.target as Element).closest<HTMLElement>("mark[data-highlight]");
    const id = mark?.dataset.highlight;
    return mark && id && annotations.editable
      ? { type: "highlight", id, anchor: mark, keyboard }
      : null;
  }

  /** Opens the toolbar for a clicked highlight, or closes it on a click elsewhere. */
  function onReaderClick(event: React.MouseEvent) {
    // A screen reader's click has no mouse button behind it.
    const keyboard = event.detail === 0;
    if (!keyboard && !window.getSelection()?.isCollapsed) return;
    const target = markTarget(event, keyboard);
    setToolbar(target);
    // The click put the focus on the mark, where Space opens the toolbar instead of scrolling.
    if (target && !keyboard) focusReader(readerRef.current);
  }

  /** Enter and Space open the toolbar for the highlight that has the focus. */
  function onReaderKeyDown(event: React.KeyboardEvent) {
    if ((event.key !== "Enter" && event.key !== " ") || event.repeat) return;
    if (!(event.target as Element).matches("mark[data-highlight]")) return;
    event.preventDefault();
    setToolbar(markTarget(event, true));
  }

  /** Gives the keyboard back after the toolbar or the comment box: to the highlight it came from, else to the document. */
  const returnFocus = useCallback((target: Target | null) => {
    if (target?.type === "highlight" && target.keyboard)
      target.anchor.focus({ preventScroll: true });
    else focusReader(readerRef.current);
  }, []);

  const closeToolbar = useCallback(() => {
    returnFocus(toolbar);
    setToolbar(null);
  }, [toolbar, returnFocus]);

  const pickColor = useCallback(
    (color: HighlightColor) => {
      if (toolbar?.type === "selection") {
        update((highlights) => [...highlights, createHighlight(toolbar.selection, color)]);
        window.getSelection()?.removeAllRanges();
      } else if (toolbar?.type === "highlight") {
        const updated = new Date().toISOString();
        update((highlights) =>
          highlights.map((h) => (h.id === toolbar.id ? { ...h, color, updated } : h)),
        );
      }
      closeToolbar();
    },
    [toolbar, closeToolbar, update],
  );

  const openComment = useCallback(() => {
    setCommenting(toolbar);
    setToolbar(null);
  }, [toolbar]);

  /** A new selection becomes a yellow highlight only once it has a comment. */
  function saveComment(comment: string | null) {
    const target = commenting;
    setCommenting(null);
    if (target?.type === "selection") {
      if (comment === null) return;
      update((highlights) => [
        ...highlights,
        { ...createHighlight(target.selection, "yellow"), comment },
      ]);
      window.getSelection()?.removeAllRanges();
    } else if (target?.type === "highlight") {
      const existing = annotations.highlights.find((h) => h.id === target.id);
      if (!existing || existing.comment === comment) return;
      const updated = new Date().toISOString();
      update((highlights) =>
        highlights.map((h) => (h.id === target.id ? { ...h, comment, updated } : h)),
      );
    }
  }

  const removeHighlight = useCallback(
    (id: string) => {
      const removed = annotations.highlights.find((h) => h.id === id);
      if (removed && docPath) {
        setLastDeleted({ docPath, highlight: removed });
        setUndoBarShown(true);
      }
      update((highlights) => highlights.filter((h) => h.id !== id));
    },
    [annotations.highlights, docPath, update],
  );

  const undoDelete = useCallback(() => {
    if (!lastDeleted || lastDeleted.docPath !== docPath) return;
    const restoredHighlight = lastDeleted.highlight;
    setLastDeleted(null);
    update((highlights) =>
      highlights.some((h) => h.id === restoredHighlight.id)
        ? highlights
        : [...highlights, restoredHighlight],
    );
  }, [lastDeleted, docPath, update]);

  const deleteHighlight = useCallback(() => {
    if (toolbar?.type !== "highlight") return;
    removeHighlight(toolbar.id);
    setToolbar(null);
    focusReader(readerRef.current);
  }, [toolbar, removeHighlight]);

  /** Scrolls the reader to a highlight and pulses it once. Returns its first mark. */
  function goToHighlight(id: string): HTMLElement | undefined {
    const marks = [
      ...(articleRef.current?.querySelectorAll<HTMLElement>(
        `mark[data-highlight="${CSS.escape(id)}"]`,
      ) ?? []),
    ];
    if (marks.length === 0) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    marks[0].scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    if (!still) {
      for (const mark of marks) {
        mark.animate(
          [{ boxShadow: "0 0 0 4px var(--ring)" }, { boxShadow: "0 0 0 0 transparent" }],
          { duration: 700, delay: 250, easing: "ease-out" },
        );
      }
    }
    return marks[0];
  }

  function editCommentFromPanel(id: string) {
    // The sheet is modal: the popover can't take focus while it's open.
    focusAfterSheet.current = "popover";
    setNotesOpen(false);
    const mark = goToHighlight(id);
    if (mark) setCommenting({ type: "highlight", id, anchor: mark });
  }

  /** The block at the top of the reader and its offset, kept while the text reflows. */
  const readingPlace = useRef<{ block: Element; offset: number } | null>(null);

  /**
   * Call before a change that reflows the text (a mode switch, which takes the
   * sidebar and margin away, or a new text size): the block at the top of the
   * reader comes back after it. At the start of the document it stays there, with
   * the masthead in view. The toolbar is placed for the old layout, so it closes.
   */
  function keepReadingPlace() {
    setToolbar(null);
    const root = readerRef.current;
    const rootTop = root ? visibleTop(root) : 0;
    const block = [...(articleRef.current?.children ?? [])].find(
      (child) => child.getBoundingClientRect().bottom > rootTop,
    );
    readingPlace.current =
      block && root?.scrollTop
        ? { block, offset: block.getBoundingClientRect().top - rootTop }
        : null;
  }

  function switchMode(next: ReaderMode) {
    if (next === mode) return;
    keepReadingPlace();
    setMode(next);
  }

  function changeTextSize(next: TextSize) {
    if (next === textSize) return;
    keepReadingPlace();
    setTextSize(next);
  }

  useLayoutEffect(() => {
    const place = readingPlace.current;
    const root = readerRef.current;
    readingPlace.current = null;
    if (!place || !root || !place.block.isConnected) return;
    const rootTop = visibleTop(root);
    root.scrollTop += place.block.getBoundingClientRect().top - rootTop - place.offset;
  }, [mode, textSize]);

  const notesShown = doc !== null && notesOpen;
  const overlayOpen =
    paletteOpen ||
    notesShown ||
    settingsOpen ||
    railSheetOpen ||
    toolbar !== null ||
    commenting !== null;
  const onFocusKey = useEffectEvent((event: KeyboardEvent) => {
    const action = focusKeyAction(
      {
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        repeat: event.repeat,
        defaultPrevented: event.defaultPrevented,
        textEntry: event.isComposing || isTextEntry(event.target),
      },
      { focus, overlayOpen, hasDocument: doc !== null },
    );
    if (!action) return;
    event.preventDefault();
    if (action === "toggle") switchMode(focus ? "annotate" : "focus");
    else if (action === "leave") switchMode("annotate");
    else setNotesOpen(true);
  });
  useEffect(() => {
    // Capture runs before the palette, sheet or dialog handle Esc, so the open
    // overlay still counts and Esc closes it without leaving focus mode.
    window.addEventListener("keydown", onFocusKey, { capture: true });
    return () => window.removeEventListener("keydown", onFocusKey, { capture: true });
  }, []);

  useEffect(() => {
    const onSettingsKey = (event: KeyboardEvent) => {
      if (!isSettingsShortcut(event) || event.repeat) return;
      event.preventDefault();
      setSettingsOpen((open) => !open);
    };
    window.addEventListener("keydown", onSettingsKey);
    return () => window.removeEventListener("keydown", onSettingsKey);
  }, []);

  const canUndo = lastDeleted !== null && lastDeleted.docPath === docPath;
  const onUndoKey = useEffectEvent((event: KeyboardEvent) => {
    if (!canUndo || !isUndoShortcut(event) || event.repeat || isTextEntry(event.target)) return;
    event.preventDefault();
    undoDelete();
  });
  useEffect(() => {
    window.addEventListener("keydown", onUndoKey);
    return () => window.removeEventListener("keydown", onUndoKey);
  }, []);

  const railPaneShown = isNarrow ? railSheetOpen : railSidebarOpen;
  const showRailPane = isNarrow ? setRailSheetOpen : setRailSidebarOpen;

  function selectRailPane(pane: RailPane) {
    showRailPane(railPane !== pane || !railPaneShown);
    setRailPane(pane);
  }

  function toggleFolder(path: string) {
    setClosedFolders((closed) => {
      const next = new Set(closed);
      if (!next.delete(path)) next.add(path);
      return next;
    });
  }

  function handleColorFilterChange(next: HighlightColor | "all") {
    setColorFilter(next);
    setMarginTab("notes");
  }

  function handleToggleOrphans() {
    // On narrow readers where the right margin is hidden (< 56rem / 896px),
    // open the highlights sheet and reset the margin tab so the pill never sticks.
    const marginVisible = (readerRef.current?.clientWidth ?? 0) >= 896;
    if (!marginVisible) {
      setMarginTab("notes");
      setNotesOpen(true);
      return;
    }
    setMarginTab((tab) => (tab === "orphans" ? "notes" : "orphans"));
  }

  function runCommand(command: CommandId) {
    switch (command) {
      case "open-file":
        return openFile();
      case "open-folder":
        return openFolder();
      case "toggle-notes":
        return setNotesOpen((open) => !open);
      case "open-settings":
        return setSettingsOpen(true);
      case "toggle-focus":
        return switchMode(focus ? "annotate" : "focus");
      case "theme-system":
      case "theme-light":
      case "theme-dark":
      case "theme-sepia":
        return theme.setSetting(command.slice("theme-".length) as ThemeSetting);
      case "text-size-small":
      case "text-size-medium":
      case "text-size-large":
        return changeTextSize(command.slice("text-size-".length) as TextSize);
    }
  }

  const edited =
    editing?.type === "highlight"
      ? annotations.highlights.find((h) => h.id === editing.id)
      : undefined;
  const headerError = error ?? annotations.error;

  const readerArea = (
    <div className="relative flex min-h-0 flex-1">
      <div
        className={cn(
          "@container min-w-0 flex-1 overflow-y-auto ring-ring outline-none ring-inset focus-visible:not-data-quiet-focus:ring-2",
          // As tall as the strip below: jumps, Tab and Page Down stop under it.
          focus && "scroll-pt-12",
        )}
        ref={readerRef}
        role="region"
        aria-label="Document"
        tabIndex={0}
        // The toolbar is fixed in the window, so it would drift away from its text.
        onScroll={toolbar ? closeToolbar : undefined}
      >
        {/* The text fades out here before it reaches focus mode's pills (FocusChrome.tsx).
            In the scroll area, so it never lies over the scrollbar. */}
        {focus && (
          <div
            aria-hidden
            className="pointer-events-none sticky top-0 z-1 -mb-12 h-12 bg-linear-to-b from-background from-85% to-transparent"
          />
        )}
        {isRail && !focus && !doc && headerError && (
          <p
            role="alert"
            className="mx-8 mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {headerError}
          </p>
        )}
        {missing && (
          <p
            className={cn(
              "mx-8 rounded-md border bg-muted px-3 py-2 text-sm text-muted-foreground",
              focus ? "mt-14" : "mt-4",
            )}
            role="status"
          >
            This file was deleted or moved. You are reading its last version and can&apos;t add
            highlights.
          </p>
        )}
        {doc ? (
          // The margin shows when the reader is at least 56rem (~900px) wide;
          // below that, and in focus mode, the highlights sheet lists the comments
          // (DESIGN.md section 5).
          <div
            className={
              focus
                ? // Room for the ticks at the right edge, clear of the comment markers.
                  "@max-4xl:pr-6"
                : // The measure is in ch, so the grid needs the text's size. Its other 21rem are
                  // the text's side padding, the margin and the space after it.
                  "mx-auto grid max-w-[calc(var(--reader-measure)+21rem)] text-(length:--reader-size) @4xl:grid-cols-[minmax(0,1fr)_16rem] @4xl:pr-4"
            }
          >
            <div className="min-w-0">
              {isRail && !focus && (
                <DocumentMasthead
                  path={doc.path}
                  root={workspace?.root ?? null}
                  words={words}
                  appStorage={annotations.location === "app"}
                  error={headerError}
                  highlights={listed}
                  orphanedCount={placement.orphaned.length}
                  colorFilter={activeColorFilter}
                  onColorFilterChange={handleColorFilterChange}
                  marginTab={activeMarginTab}
                  onToggleOrphans={handleToggleOrphans}
                />
              )}
              <article
                className={cn(
                  "markdown-body px-6 sm:px-8",
                  isRail && !focus ? "pt-4 pb-12" : "py-12",
                )}
                data-focus={focus || undefined}
                data-numbered-sections={numbered || undefined}
                ref={articleRef}
                onMouseUp={onReaderMouseUp}
                onClick={onReaderClick}
                onKeyDown={onReaderKeyDown}
              >
                <Markdown
                  source={doc.content}
                  highlights={placed}
                  resolveImageSrc={(src) => imageSrc(doc, src)}
                  onLinkClick={(href) => followLink(doc.path, href)}
                />
              </article>
            </div>
            {!focus && (
              <MarginNotes
                className="hidden @4xl:block"
                variant={isRail ? "rail" : "classic"}
                colorFilter={activeColorFilter}
                marginTab={activeMarginTab}
                orphaned={placement.orphaned}
                highlights={listed}
                article={articleRef}
                activeId={activeId}
                onSelect={(id, mark, keyboard) => {
                  if (annotations.editable)
                    setToolbar({ type: "highlight", id, anchor: mark, keyboard });
                }}
                onEditComment={(id, mark) => setCommenting({ type: "highlight", id, anchor: mark })}
                onDelete={(id) => {
                  removeHighlight(id);
                  // Its menu closes first and gives the focus to a button that is gone.
                  window.setTimeout(() => focusReader(readerRef.current));
                }}
              />
            )}
          </div>
        ) : (
          <Empty className="h-full">
            <EmptyHeader>
              <EmptyTitle>{workspace ? "No file open." : "Nothing open."}</EmptyTitle>
              <EmptyDescription>
                {workspace
                  ? "Pick a file from the sidebar to start reading."
                  : "Open a markdown file or folder to start reading."}
              </EmptyDescription>
            </EmptyHeader>
            {!workspace && (
              <EmptyContent>
                <div className="flex gap-2">
                  <Button onClick={openFolder}>
                    <FolderOpen data-icon="inline-start" />
                    Open folder
                  </Button>
                  <Button variant="outline" onClick={openFile}>
                    <FileText data-icon="inline-start" />
                    Open file
                  </Button>
                </div>
              </EmptyContent>
            )}
          </Empty>
        )}
      </div>
      {focus && (
        <FocusChrome
          fileName={fileName}
          highlights={listed}
          words={words}
          error={headerError}
          scrollRoot={readerRef}
          article={articleRef}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenNotes={() => setNotesOpen(true)}
          onSelectHighlight={goToHighlight}
          onExitFocus={() => switchMode("annotate")}
        />
      )}
    </div>
  );

  const overlays = (
    <>
      <Sheet open={notesShown} onOpenChange={setNotesOpen}>
        <SheetContent
          className="gap-0 data-[side=right]:w-80"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (focusAfterSheet.current) event.preventDefault();
            if (focusAfterSheet.current === "reader") focusReader(readerRef.current);
            focusAfterSheet.current = null;
          }}
        >
          <SheetTitle className="sr-only">Highlights</SheetTitle>
          <NotesPanel
            highlights={listed}
            orphaned={placement.orphaned}
            onSelect={(id) => {
              focusAfterSheet.current = "reader";
              setNotesOpen(false);
              goToHighlight(id);
            }}
            onEditComment={editCommentFromPanel}
            onDelete={removeHighlight}
          />
        </SheetContent>
      </Sheet>
      {doc && toolbar && (
        <HighlightToolbar
          anchor={toolbar.anchor.getBoundingClientRect()}
          color={edited?.color}
          onPick={pickColor}
          commented={Boolean(edited?.comment)}
          onComment={openComment}
          onDelete={toolbar.type === "highlight" ? deleteHighlight : undefined}
          autoFocus={toolbar.type === "highlight" && toolbar.keyboard}
          onDismiss={closeToolbar}
        />
      )}
      {doc && commenting && (
        <CommentPopover
          anchor={commenting.anchor}
          comment={edited?.comment ?? null}
          onSave={saveComment}
          onCancel={() => setCommenting(null)}
          onReturnFocus={() => returnFocus(commenting)}
        />
      )}
      {canUndo && undoBarShown && (
        <UndoToast
          onUndo={() => {
            undoDelete();
            focusReader(readerRef.current);
          }}
          onDismiss={() => {
            setUndoBarShown(false);
            focusReader(readerRef.current);
          }}
        />
      )}
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        tree={workspace?.tree ?? []}
        headings={doc ? headings : null}
        highlights={listed}
        theme={theme.setting}
        textSize={textSize}
        focus={focus}
        onShowFile={(path) => run(() => showFile(path))}
        onShowHeading={(offset) =>
          articleRef.current
            ?.querySelector(`:is(h1, h2, h3, h4, h5, h6)[data-source-start="${offset}"]`)
            ?.scrollIntoView()
        }
        onShowHighlight={goToHighlight}
        onCommand={runCommand}
        onFocusReader={() => focusReader(readerRef.current)}
      />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        theme={theme.setting}
        onThemeChange={theme.setSetting}
        textSize={textSize}
        onTextSizeChange={changeTextSize}
        accent={accent}
        onAccentChange={setAccent}
        layout={layout}
        onLayoutChange={setLayout}
        fonts={fonts.fonts}
        onFontChange={fonts.setFont}
      />
    </>
  );

  if (isRail) {
    const railSidebarProps = {
      activePane: railPane,
      // A single open file is named by its row in the tree.
      workspaceTitle: workspace?.root ? workspace.title : null,
      tree: workspace?.tree ?? [],
      selectedPath: doc?.path ?? null,
      onSelectFile: (path: string) => run(() => showFile(path)),
      closedFolders,
      onToggleFolder: toggleFolder,
      headings,
      counts: noteCounts,
      totalHighlights: listed.length,
      numbered,
      hasDocument: doc !== null,
      scrollRoot: readerRef,
      // The narrow window's sheet lies over the text it jumped to.
      onJump: () => setRailSheetOpen(false),
      onOpenFolder: openFolder,
      onOpenFile: openFile,
    };

    return (
      <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground">
        {windowFrame && <TitleBar frame={windowFrame} fileName={fileName} />}
        <div className="flex min-h-0 flex-1">
          {!focus && (
            <>
              <IconRail
                activePane={railPane}
                sidebarOpen={railPaneShown}
                onSelectPane={selectRailPane}
                onOpenPalette={() => setPaletteOpen(true)}
                hasDocument={doc !== null}
                highlightCount={listed.length}
                orphanedCount={placement.orphaned.length}
                notesOpen={notesOpen}
                onToggleNotes={() => setNotesOpen((open) => !open)}
                colorFilter={activeColorFilter}
                onClearFilter={() => {
                  setColorFilter("all");
                  // The button goes away with the filter, so the keyboard returns to the text.
                  focusReader(readerRef.current);
                }}
                onEnterFocus={() => switchMode("focus")}
                theme={theme.setting}
                onThemeChange={theme.setSetting}
                onOpenSettings={() => setSettingsOpen(true)}
                updateVersion={appUpdate.ready?.version ?? null}
                onInstallUpdate={() => run(appUpdate.install)}
              />
              {!isNarrow && railSidebarOpen && <RailSidebar {...railSidebarProps} />}
              {isNarrow && (
                <Sheet open={railSheetOpen} onOpenChange={setRailSheetOpen}>
                  <SheetContent
                    side="left"
                    className="p-0 data-[side=left]:w-64"
                    aria-describedby={undefined}
                    onCloseAutoFocus={(event) => {
                      event.preventDefault();
                      focusReader(readerRef.current);
                    }}
                  >
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <RailSidebar {...railSidebarProps} className="h-full w-full border-r-0 pt-14" />
                  </SheetContent>
                </Sheet>
              )}
              {doc && (
                <GlossSpine
                  highlights={listed}
                  colorFilter={activeColorFilter}
                  scrollRoot={readerRef}
                  article={articleRef}
                  onSelectHighlight={goToHighlight}
                />
              )}
            </>
          )}
          <main className="relative flex min-w-0 flex-1 flex-col">{readerArea}</main>
        </div>
        {overlays}
      </div>
    );
  }

  return (
    <SidebarProvider
      className="h-dvh min-h-0 overflow-hidden"
      style={{ "--sidebar-width": "260px" } as React.CSSProperties}
    >
      {!focus && (
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Open file" onClick={openFile}>
                  <FileText />
                  <span>Open file</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Open folder" onClick={openFolder}>
                  <FolderOpen />
                  <span>Open folder</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            {workspace && (
              <SidebarTabs
                title={workspace.title}
                files={
                  workspace.tree.length > 0 ? (
                    <FileTree
                      nodes={workspace.tree}
                      selectedPath={doc?.path ?? null}
                      onSelect={(path) => run(() => showFile(path))}
                    />
                  ) : (
                    <p className="px-2 text-xs text-muted-foreground">
                      No markdown files in this folder.
                    </p>
                  )
                }
                outline={
                  doc ? (
                    <Outline headings={headings} counts={noteCounts} scrollRoot={readerRef} />
                  ) : (
                    <p className="px-2 text-xs text-muted-foreground">No file open.</p>
                  )
                }
              />
            )}
          </SidebarContent>
          <SidebarRail />
        </Sidebar>
      )}

      <SidebarInset className="min-w-0">
        {focus && windowFrame && <TitleBar frame={windowFrame} fileName={fileName} />}
        {!focus && (
          <Header
            path={doc?.path ?? null}
            root={workspace?.root ?? null}
            appStorage={annotations.location === "app"}
            error={headerError}
            updateVersion={appUpdate.ready?.version ?? null}
            onInstallUpdate={() => run(appUpdate.install)}
            notesOpen={notesOpen}
            onToggleNotes={() => setNotesOpen((open) => !open)}
            theme={theme.setting}
            onThemeChange={theme.setSetting}
            onOpenSettings={() => setSettingsOpen(true)}
            onEnterFocus={() => switchMode("focus")}
            highlightCount={listed.length}
            orphaned={placement.orphaned}
            onDeleteOrphan={removeHighlight}
            windowFrame={windowFrame}
          />
        )}

        {readerArea}
        {overlays}
      </SidebarInset>
    </SidebarProvider>
  );
}

export default App;
