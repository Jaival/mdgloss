import { useEffect, useRef, useState, type RefObject } from "react";
import { ChevronRight, FileText, Folder } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { TreeNode } from "../files/tree";
import { focusReader } from "../focus/reader";
import { countLabel } from "../header/breadcrumb";
import { headingInView, type Heading } from "../markdown/headings";
import type { RailPane } from "./IconRail";

const VIEW_LINE = 80;

/** A number of highlights. A section number is mono in the accent, so the two never look alike. */
const COUNT =
  "-my-px shrink-0 rounded-full border border-sidebar-border bg-background px-1.5 text-[11px] leading-4 font-medium text-muted-foreground tabular-nums";

function findHeading(root: HTMLElement | null, id: string): Element | null | undefined {
  return root?.querySelector(`#${CSS.escape(id)}`);
}

interface RailSidebarProps {
  activePane: RailPane;
  workspaceTitle: string | null;
  tree: TreeNode[];
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  /** Paths of the folders that are closed in the tree. */
  closedFolders: ReadonlySet<string>;
  onToggleFolder: (path: string) => void;
  headings: readonly Heading[];
  counts: readonly number[];
  totalHighlights: number;
  /** Number the H2 sections 01, 02…, as the document does. */
  numbered: boolean;
  hasDocument: boolean;
  scrollRoot: RefObject<HTMLElement | null>;
  /** A heading was picked and the reader scrolled to it. */
  onJump: () => void;
  onOpenFolder: () => void;
  onOpenFile: () => void;
  className?: string;
}

/**
 * Theme-matched collapsible sidebar for the Gloss Rail layout (docs/DESIGN.md section 5).
 * Follows Light, Sepia, and Dark via semantic sidebar tokens.
 */
export function RailSidebar({
  activePane,
  workspaceTitle,
  tree,
  selectedPath,
  onSelectFile,
  closedFolders,
  onToggleFolder,
  headings,
  counts,
  totalHighlights,
  numbered,
  hasDocument,
  scrollRoot,
  onJump,
  onOpenFolder,
  onOpenFile,
  className,
}: RailSidebarProps) {
  return (
    <aside
      aria-label={activePane === "sections" ? "Sections" : "Files"}
      className={cn(
        "flex w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-2.5 py-3 text-sidebar-foreground",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between px-2 pb-2 text-xs font-medium text-muted-foreground">
        {activePane === "sections" ? (
          <>
            <span>Sections</span>
            {totalHighlights > 0 && (
              <span
                className={COUNT}
                aria-label={countLabel(totalHighlights, "highlight", "highlights")}
              >
                {totalHighlights}
              </span>
            )}
          </>
        ) : (
          <span className="truncate">{workspaceTitle ?? "Files"}</span>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {activePane === "sections" ? (
          <SectionsPane
            headings={headings}
            counts={counts}
            numbered={numbered}
            hasDocument={hasDocument}
            scrollRoot={scrollRoot}
            onJump={onJump}
          />
        ) : (
          <FilesPane
            title={workspaceTitle}
            tree={tree}
            selectedPath={selectedPath}
            onSelectFile={onSelectFile}
            closedFolders={closedFolders}
            onToggleFolder={onToggleFolder}
          />
        )}
      </div>
      <div className="mt-2 flex gap-1.5 border-t border-sidebar-border pt-2.5">
        <button
          type="button"
          className="flex-1 rounded-md border border-sidebar-border bg-background px-2 py-1.5 text-xs font-medium text-foreground outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          onClick={onOpenFolder}
        >
          Open folder
        </button>
        <button
          type="button"
          className="flex-1 rounded-md border border-sidebar-border bg-background px-2 py-1.5 text-xs font-medium text-foreground outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          onClick={onOpenFile}
        >
          Open file
        </button>
      </div>
    </aside>
  );
}

function SectionsPane({
  headings,
  counts,
  numbered,
  hasDocument,
  scrollRoot,
  onJump,
}: {
  headings: readonly Heading[];
  counts: readonly number[];
  numbered: boolean;
  hasDocument: boolean;
  scrollRoot: RefObject<HTMLElement | null>;
  onJump: () => void;
}) {
  const [current, setCurrent] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = scrollRoot.current;
    if (!root) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = root.getBoundingClientRect().top;
      const tops = headings.map(
        (h) => (findHeading(root, h.id)?.getBoundingClientRect().top ?? Infinity) - top,
      );
      setCurrent(headingInView(tops, VIEW_LINE));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [headings, scrollRoot]);

  useEffect(() => {
    listRef.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
  }, [current]);

  function goTo(id: string) {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    findHeading(scrollRoot.current, id)?.scrollIntoView({
      block: "start",
      behavior: still ? "auto" : "smooth",
    });
    focusReader(scrollRoot.current);
    onJump();
  }

  let h2Index = 0;
  const topDepth = headings.length > 0 ? Math.min(...headings.map((h) => h.depth)) : 1;

  return (
    <div>
      {!hasDocument ? (
        <p className="px-2 text-xs text-muted-foreground">No file open.</p>
      ) : headings.length === 0 ? (
        <p className="px-2 text-xs text-muted-foreground">No headings in this file.</p>
      ) : (
        <ul ref={listRef} className="flex flex-col gap-0.5">
          {headings.map((heading, i) => {
            const num = numbered && heading.depth === 2 ? String(++h2Index).padStart(2, "0") : null;
            const active = i === current;
            const indent = Math.max(0, heading.depth - topDepth);
            return (
              <li key={heading.id}>
                <button
                  type="button"
                  data-active={active || undefined}
                  aria-current={active ? "location" : undefined}
                  title={heading.text}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md py-1.5 pr-2 text-left text-xs text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                    active &&
                      "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--primary)]",
                  )}
                  style={{ paddingLeft: `${0.5 + indent * 0.65}rem` }}
                  onClick={() => goTo(heading.id)}
                >
                  <span className="flex min-w-0 items-baseline gap-1.5">
                    {num && (
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-primary tabular-nums">
                        {num}
                      </span>
                    )}
                    <span className="truncate">{heading.text}</span>
                  </span>
                  {counts[i] > 0 && (
                    <span
                      className={COUNT}
                      aria-label={countLabel(counts[i], "highlight", "highlights")}
                    >
                      {counts[i]}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

interface TreeProps {
  tree: TreeNode[];
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  closedFolders: ReadonlySet<string>;
  onToggleFolder: (path: string) => void;
}

function FilesPane({
  title,
  tree,
  selectedPath,
  onSelectFile,
  closedFolders,
  onToggleFolder,
}: {
  title: string | null;
} & TreeProps) {
  return (
    <div>
      {tree.length === 0 ? (
        <p className="px-2 text-xs text-muted-foreground">
          {title ? "No markdown files in this folder." : "Open a folder or file below."}
        </p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {tree.map((node) => (
            <RailTreeItem
              key={node.path}
              node={node}
              selectedPath={selectedPath}
              onSelectFile={onSelectFile}
              closedFolders={closedFolders}
              onToggleFolder={onToggleFolder}
              // With folders in the list, files line up with the folder icons, past the arrows.
              fileInset={tree.some((other) => other.kind === "directory") ? 1.25 : 0}
              depth={0}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function RailTreeItem({
  node,
  selectedPath,
  onSelectFile,
  closedFolders,
  onToggleFolder,
  fileInset,
  depth,
}: {
  node: TreeNode;
  /** Extra space before a file's icon, in rem. */
  fileInset: number;
  depth: number;
} & Omit<TreeProps, "tree">) {
  const indent = 0.5 + depth * 0.75;

  if (node.kind === "directory") {
    return (
      <li>
        <Collapsible
          open={!closedFolders.has(node.path)}
          onOpenChange={() => onToggleFolder(node.path)}
          className="group/collapsible"
        >
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              style={{ paddingLeft: `${indent}rem` }}
            >
              <ChevronRight className="size-3.5 shrink-0 transition-transform group-data-[state=open]/collapsible:rotate-90" />
              <Folder className="size-3.5 shrink-0" />
              <span className="truncate">{node.name}</span>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="flex flex-col gap-0.5">
              {node.children.map((child) => (
                <RailTreeItem
                  key={child.path}
                  node={child}
                  selectedPath={selectedPath}
                  onSelectFile={onSelectFile}
                  closedFolders={closedFolders}
                  onToggleFolder={onToggleFolder}
                  fileInset={fileInset}
                  depth={depth + 1}
                />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </li>
    );
  }

  const selected = node.path === selectedPath;
  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "page" : undefined}
        title={node.path}
        className={cn(
          "flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          selected &&
            "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--primary)]",
        )}
        style={{ paddingLeft: `${indent + fileInset}rem` }}
        onClick={() => onSelectFile(node.path)}
      >
        <FileText className="size-3.5 shrink-0" />
        <span className="truncate">{node.name}</span>
      </button>
    </li>
  );
}
