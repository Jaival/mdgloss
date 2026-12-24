import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { Unlink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { CardMenu } from "../annotations/CardMenu";
import { HIGHLIGHT_BORDER, HIGHLIGHT_FILL, HIGHLIGHT_SOLID } from "../annotations/colors";
import { OrphanList } from "../annotations/OrphanList";
import type { Highlight, HighlightColor } from "../annotations/types";
import { layoutMargin, type MarginItem } from "./layout";

/** Space between two cards, and between two dots, in px. */
const CARD_GAP = 8;
const DOT_GAP = 2;

/** From the top of a rail note to its dot and leader line, in px. */
const LEADER_Y = 9.5;

const DATE = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

interface MarginNotesProps {
  /** The highlights shown in the reader, in document order. */
  highlights: Highlight[];
  /** The rendered document, holding the highlights' <mark>s. */
  article: RefObject<HTMLElement | null>;
  /** The highlight the toolbar or comment popover is acting on. */
  activeId: string | null;
  /** A dot was clicked: act on the highlight whose first mark is `mark`. */
  onSelect: (id: string, mark: HTMLElement, keyboard: boolean) => void;
  onEditComment: (id: string, mark: HTMLElement) => void;
  onDelete: (id: string) => void;
  /** "rail" uses unboxed leader-line marginalia (●───│) without card shadows. */
  variant?: "classic" | "rail";
  /** Active color filter in the rail layout; dims non-matching margin items. */
  colorFilter?: HighlightColor | "all";
  /** Inline orphan tab in the rail layout. */
  marginTab?: "notes" | "orphans";
  orphaned?: Highlight[];
  className?: string;
}

/** Where a box ended up, and how far below its highlight's line it was pushed. */
interface Place {
  top: number;
  drop: number;
}

function marksOf(article: HTMLElement, id: string): NodeListOf<HTMLElement> {
  return article.querySelectorAll(`mark[data-highlight="${CSS.escape(id)}"]`);
}

/**
 * The right margin beside the document (docs/DESIGN.md section 5): a comment
 * card (or unboxed leader-line gloss in "rail" mode) next to each commented
 * highlight, and a dot next to each other one. The placement maths is
 * layoutMargin; this measures the marks and boxes and re-lays them whenever
 * the document, the margin or a card changes size. Pointing at a box, or moving
 * the focus to it, marks its highlight in the text, and the other way round.
 */
export function MarginNotes({
  highlights,
  article,
  activeId,
  onSelect,
  onEditComment,
  onDelete,
  variant = "classic",
  colorFilter = "all",
  marginTab = "notes",
  orphaned = [],
  className,
}: MarginNotesProps) {
  const isRail = variant === "rail";
  const marginRef = useRef<HTMLElement>(null);
  const boxes = useRef(new Map<string, HTMLElement>());
  const [places, setPlaces] = useState(new Map<string, Place>());
  const [linked, setLinked] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(new Set<string>());

  const relayout = useEffectEvent(() => {
    const margin = marginRef.current;
    const doc = article.current;
    // Hidden (narrow reader or orphan view): nothing to measure until it shows again.
    if (!margin || !doc || margin.offsetParent === null || marginTab === "orphans") return;
    const origin = margin.getBoundingClientRect().top;
    const cards: (MarginItem & { id: string })[] = [];
    const dots: (MarginItem & { id: string })[] = [];
    for (const h of highlights) {
      const line = marksOf(doc, h.id)[0]?.getClientRects()[0];
      const box = boxes.current.get(h.id);
      if (!line || !box) continue;
      const height = box.offsetHeight;
      const lineTop = line.top - origin;
      const lineBottom = line.bottom - origin;
      const middle = (lineTop + lineBottom) / 2;
      // A dot, or a rail note's dot, sits in the middle of the line its highlight starts on.
      const anchor = !h.comment ? middle - height / 2 : isRail ? middle - LEADER_Y : lineTop;
      // The rail has one column, so its dots and notes are laid out together.
      (h.comment || isRail ? cards : dots).push({ id: h.id, lineTop, lineBottom, anchor, height });
    }
    const next = new Map<string, Place>();
    for (const [column, gap] of [
      [cards, CARD_GAP],
      [dots, DOT_GAP],
    ] as const) {
      layoutMargin(column, gap).forEach((top, i) =>
        next.set(column[i].id, { top, drop: top - column[i].anchor }),
      );
    }
    setPlaces(next);
  });

  // Before paint, so a changed document never shows its cards in the old places.
  useLayoutEffect(() => relayout(), [highlights, marginTab, variant]);

  // Resizing the window or the sidebar, a font or size change, images loading,
  // the margin showing again, a card expanding: anything that moves the marks
  // or changes a box's height resizes one of these.
  useEffect(() => {
    // Observer callbacks run before paint; flush so the cards move in the same frame.
    const observer = new ResizeObserver(() => flushSync(relayout));
    if (article.current) observer.observe(article.current);
    if (marginRef.current) observer.observe(marginRef.current);
    for (const box of boxes.current.values()) observer.observe(box);
    return () => observer.disconnect();
  }, [article, highlights, marginTab]);

  // Pointing at a highlight in the text, or moving the focus to it, links it to its note.
  useEffect(() => {
    const doc = article.current;
    if (!doc) return;
    const link = (event: Event) =>
      setLinked(
        (event.target as Element).closest("mark[data-highlight]")?.getAttribute("data-highlight") ??
          null,
      );
    // Not pointerleave: that comes after the next box's pointerenter and would undo it.
    const unlink = () => setLinked(null);
    doc.addEventListener("pointerover", link);
    doc.addEventListener("pointerout", unlink);
    doc.addEventListener("focusin", link);
    doc.addEventListener("focusout", unlink);
    return () => {
      doc.removeEventListener("pointerover", link);
      doc.removeEventListener("pointerout", unlink);
      doc.removeEventListener("focusin", link);
      doc.removeEventListener("focusout", unlink);
    };
  }, [article]);

  // Set on the marks directly: rendering the whole document again on every hover is too slow.
  useEffect(() => {
    if (!linked || !article.current) return;
    const marks = [...marksOf(article.current, linked)];
    for (const mark of marks) mark.dataset.linked = "";
    return () => {
      for (const mark of marks) delete mark.dataset.linked;
    };
  }, [article, highlights, linked]);

  function toggle(id: string) {
    setExpanded((shown) => {
      const next = new Set(shown);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function withMark(id: string, act: (mark: HTMLElement) => void) {
    const mark = article.current && marksOf(article.current, id)[0];
    if (mark) act(mark);
  }

  if (isRail && marginTab === "orphans") {
    return (
      <aside
        ref={marginRef}
        aria-label="Text not found"
        className={cn("relative pt-10", className)}
      >
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Unlink className="size-3.5" aria-hidden />
          <span>Text not found ({orphaned.length})</span>
        </div>
        <OrphanList orphaned={orphaned} onDelete={onDelete} />
      </aside>
    );
  }

  return (
    <aside ref={marginRef} aria-label="Comments" className={cn("relative", className)}>
      {highlights.map((h) => {
        const { top, drop = 0 } = places.get(h.id) ?? {};
        const isLinked = h.id === linked || h.id === activeId;
        const place = {
          ref: (box: HTMLElement | null) => {
            if (!box) return;
            boxes.current.set(h.id, box);
            return () => void boxes.current.delete(h.id);
          },
          style: { top },
          onPointerEnter: () => setLinked(h.id),
          onPointerLeave: () => setLinked(null),
          onFocus: () => setLinked(h.id),
          onBlur: () => setLinked(null),
        };
        const hidden = top === undefined && "invisible";
        const dimmed = colorFilter !== "all" && h.color !== colorFilter;

        if (!h.comment) {
          return (
            <button
              key={h.id}
              {...place}
              type="button"
              aria-label={`Highlight: ${h.quote}`}
              title={h.quote}
              className={cn(
                "absolute left-0 flex items-center justify-center rounded-full outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring",
                isRail ? "size-6" : "size-4",
                dimmed && "opacity-25",
                hidden,
              )}
              // A click from the keyboard has no mouse button behind it.
              onClick={(event) =>
                withMark(h.id, (mark) => onSelect(h.id, mark, event.detail === 0))
              }
            >
              <span
                className={cn(
                  "size-2 rounded-full transition-transform",
                  isRail
                    ? HIGHLIGHT_SOLID[h.color]
                    : cn("border border-foreground/15", HIGHLIGHT_FILL[h.color]),
                  isLinked && "scale-150",
                  h.id === activeId && "ring-2 ring-primary ring-offset-1 ring-offset-background",
                )}
              />
            </button>
          );
        }

        const open = expanded.has(h.id);

        if (isRail) {
          return (
            <div
              key={h.id}
              {...place}
              className={cn(
                "absolute right-0 left-7 rounded-r-sm border-l-2 pl-2.5 transition-[opacity,background-color]",
                HIGHLIGHT_BORDER[h.color],
                isLinked && "bg-muted",
                h.id === activeId && "ring-2 ring-primary",
                dimmed && "opacity-25",
                hidden,
              )}
            >
              {/* Leader line from the text column, at the highlight's own line, to the note:
                  straight when the note is level with it, bent when it was pushed down. */}
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -left-[62px] w-[22px] border-t transition-opacity",
                  drop > 0 && "border-r",
                  isLinked ? "opacity-100" : "opacity-40",
                )}
                style={{
                  top: 9 - drop,
                  height: drop + 1,
                  borderColor: `var(--highlight-${h.color}-solid)`,
                }}
              />
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-[9px] -left-10 h-px w-[38px] transition-opacity",
                  HIGHLIGHT_SOLID[h.color],
                  isLinked ? "opacity-100" : "opacity-40",
                )}
              />
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-[6.5px] -left-[21px] size-1.5 rounded-full",
                  HIGHLIGHT_SOLID[h.color],
                )}
              />
              <button
                type="button"
                aria-expanded={open}
                className="flex w-full flex-col gap-1 rounded-sm py-0.5 pr-7 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => toggle(h.id)}
              >
                <span className={cn("leading-snug whitespace-pre-wrap", !open && "line-clamp-4")}>
                  {h.comment}
                </span>
                <time dateTime={h.updated} className="text-[11px] text-muted-foreground">
                  {DATE.format(new Date(h.updated))}
                </time>
              </button>
              <CardMenu
                className="absolute top-0 right-0"
                commented
                onEditComment={() => withMark(h.id, (mark) => onEditComment(h.id, mark))}
                onDelete={() => onDelete(h.id)}
              />
            </div>
          );
        }

        return (
          <Card
            key={h.id}
            {...place}
            size="sm"
            className={cn(
              "absolute right-0 left-5 gap-0 rounded-md border-l-3 py-0",
              HIGHLIGHT_BORDER[h.color],
              isLinked && "bg-muted",
              h.id === activeId && "ring-2 ring-primary",
              hidden,
            )}
          >
            <button
              type="button"
              aria-expanded={open}
              className="flex flex-col gap-1 rounded-md p-2.5 pr-9 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => toggle(h.id)}
            >
              <span className={cn("leading-snug whitespace-pre-wrap", !open && "line-clamp-4")}>
                {h.comment}
              </span>
              <time dateTime={h.updated} className="text-xs text-muted-foreground">
                {DATE.format(new Date(h.updated))}
              </time>
            </button>
            <CardMenu
              className="absolute top-1 right-1"
              commented
              onEditComment={() => withMark(h.id, (mark) => onEditComment(h.id, mark))}
              onDelete={() => onDelete(h.id)}
            />
          </Card>
        );
      })}
    </aside>
  );
}
