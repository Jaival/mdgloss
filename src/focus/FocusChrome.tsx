import { useEffect, useRef, useState, type RefObject } from "react";
import { FileText, MessageSquare, X } from "lucide-react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { MOD_KEY } from "@/lib/keys";
import { cn } from "@/lib/utils";
import type { Highlight } from "../annotations/types";
import { countLabel } from "../header/breadcrumb";
import {
  groupTicks,
  progressLabel,
  readingProgress,
  tickPositions,
  type TickGroup,
} from "./reading";
import { TickButtons } from "./TickButtons";

interface FocusChromeProps {
  /** The open file's name, or null when no file is open. */
  fileName: string | null;
  /** The open file's highlights shown in the reader, in document order. */
  highlights: Highlight[];
  /** Words in the open file, for the time left. */
  words: number;
  /** A load or save error; the header that shows it is hidden in focus mode. */
  error: string | null;
  /** The reader's scroll area. */
  scrollRoot: RefObject<HTMLElement | null>;
  /** The rendered document, holding the highlights' <mark>s. */
  article: RefObject<HTMLElement | null>;
  onOpenPalette: () => void;
  onOpenNotes: () => void;
  onSelectHighlight: (id: string) => void;
  onExitFocus: () => void;
}

/** A floating rounded label over the reader (mockup B). */
const PILL =
  "absolute z-10 flex items-center gap-1.5 rounded-full border bg-popover/90 px-2.5 py-1 text-xs text-popover-foreground backdrop-blur-sm [&_svg]:size-3.5";
const BUTTON_PILL = `${PILL} outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring`;

/**
 * What focus mode shows over the reader (docs/DESIGN.md section 5): a progress
 * line along the top, the file-name pill that opens the palette, a quiet exit
 * pill, the highlights pill, the progress and time left, and a tick per highlight
 * inset from the right edge so it clears the scrollbar. The reader (App.tsx) keeps
 * the text clear of the pills at the top.
 */
export function FocusChrome({
  fileName,
  highlights,
  words,
  error,
  scrollRoot,
  article,
  onOpenPalette,
  onOpenNotes,
  onSelectHighlight,
  onExitFocus,
}: FocusChromeProps) {
  const [progress, setProgress] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const [track, setTrack] = useState<{ height: number; groups: TickGroup[] }>({
    height: 0,
    groups: [],
  });

  useEffect(() => {
    const root = scrollRoot.current;
    const doc = article.current;
    if (!root || !doc) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setProgress(readingProgress(root.scrollTop, root.scrollHeight, root.clientHeight));
      const origin = root.getBoundingClientRect().top - root.scrollTop;
      const items = highlights.flatMap((h) => {
        const mark = doc.querySelector(`mark[data-highlight="${CSS.escape(h.id)}"]`);
        return mark
          ? [{ id: h.id, color: h.color, top: mark.getBoundingClientRect().top - origin }]
          : [];
      });
      const height = trackRef.current?.clientHeight ?? 0;
      setTrack({ height, groups: groupTicks(tickPositions(items, root.scrollHeight), height) });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    root.addEventListener("scroll", schedule, { passive: true });
    // Window and font changes, images loading, a reload: anything that moves the text.
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(doc);
    return () => {
      root.removeEventListener("scroll", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scrollRoot, article, highlights, words, fileName]);

  return (
    <>
      {fileName && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-10 h-0.5 bg-primary"
          style={{ width: `${progress * 100}%` }}
        />
      )}
      <button
        type="button"
        className={cn(BUTTON_PILL, "top-3 left-3 max-w-[48%]")}
        aria-label={`${fileName ?? "mdgloss"}: open the command palette`}
        title="Command palette"
        onClick={onOpenPalette}
      >
        <FileText aria-hidden />
        <span className="min-w-0 truncate font-medium">{fileName ?? "mdgloss"}</span>
        <KbdGroup>
          <Kbd>{MOD_KEY}</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </button>
      <button
        type="button"
        className={cn(BUTTON_PILL, "top-3 right-6 text-muted-foreground")}
        aria-label="Exit focus mode"
        aria-keyshortcuts="Escape"
        title="Exit focus mode (Esc)"
        onClick={onExitFocus}
      >
        <X aria-hidden />
        <span>Exit</span>
        <Kbd>Esc</Kbd>
      </button>
      {error && (
        <span
          role="alert"
          title={error}
          className={cn(PILL, "top-12 right-6 max-w-[40%] truncate text-destructive")}
        >
          {error}
        </span>
      )}
      {fileName && (
        <>
          <span className={cn(PILL, "bottom-3 left-3 text-muted-foreground")}>
            {progressLabel(words, progress)}
          </span>
          <button
            type="button"
            className={cn(BUTTON_PILL, "right-6 bottom-3")}
            title="Highlights list"
            aria-label={`${countLabel(highlights.length, "highlight", "highlights")}: open the list`}
            aria-keyshortcuts="N"
            onClick={onOpenNotes}
          >
            <MessageSquare aria-hidden />
            {countLabel(highlights.length, "highlight", "highlights")}
            <Kbd>N</Kbd>
          </button>
          <div
            ref={trackRef}
            role="group"
            aria-label="Highlights in this document"
            className="pointer-events-none absolute top-14 right-4 bottom-14 z-10 w-6"
          >
            <span aria-hidden className="absolute inset-y-0 right-1 w-1 rounded-full bg-muted" />
            <TickButtons
              groups={track.groups}
              height={track.height}
              highlights={highlights}
              scrollRoot={scrollRoot}
              onSelect={onSelectHighlight}
              tickClassName="right-0.5 h-[3px] w-2 rounded-full"
            />
          </div>
        </>
      )}
    </>
  );
}
