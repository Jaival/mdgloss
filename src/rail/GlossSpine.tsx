import { useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { HIGHLIGHT_SOLID } from "../annotations/colors";
import { stripMarkdown } from "../annotations/format";
import type { Highlight, HighlightColor } from "../annotations/types";
import { focusReader } from "../focus/reader";
import { groupTicks, tickPositions, type TickGroup } from "../focus/reading";

interface GlossSpineProps {
  highlights: Highlight[];
  colorFilter: HighlightColor | "all";
  scrollRoot: RefObject<HTMLElement | null>;
  article: RefObject<HTMLElement | null>;
  onSelectHighlight: (id: string) => void;
}

interface SpineLayout {
  /** The spine's height in px, the same as the reader's. */
  height: number;
  /** The part of the document in view, in percent of its height. */
  viewTop: number;
  viewHeight: number;
  groups: TickGroup[];
}

/**
 * The Gloss Spine (docs/DESIGN.md section 5): a live viewport bracket in
 * --primary and a coloured tick for every highlight, at its place in the
 * document. Ticks too close to click apart share one target, which goes to the
 * next of its highlights on each click.
 */
export function GlossSpine({
  highlights,
  colorFilter,
  scrollRoot,
  article,
  onSelectHighlight,
}: GlossSpineProps) {
  const [layout, setLayout] = useState<SpineLayout>({
    height: 0,
    viewTop: 0,
    viewHeight: 100,
    groups: [],
  });
  /** The last highlight gone to from here, so the next click in its group moves on. */
  const lastJump = useRef<string | null>(null);

  useEffect(() => {
    const root = scrollRoot.current;
    const doc = article.current;
    if (!root || !doc) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const scrollHeight = Math.max(1, root.scrollHeight);
      const viewHeight = Math.min(100, Math.max(4, (root.clientHeight / scrollHeight) * 100));
      const viewTop = Math.max(
        0,
        Math.min(100 - viewHeight, (root.scrollTop / scrollHeight) * 100),
      );

      const origin = root.getBoundingClientRect().top - root.scrollTop;
      const items = highlights.flatMap((h) => {
        const mark = doc.querySelector(`mark[data-highlight="${CSS.escape(h.id)}"]`);
        return mark
          ? [{ id: h.id, color: h.color, top: mark.getBoundingClientRect().top - origin }]
          : [];
      });
      const height = root.clientHeight;
      const groups = groupTicks(tickPositions(items, scrollHeight), height);
      setLayout({ height, viewTop, viewHeight, groups });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    root.addEventListener("scroll", schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(doc);
    return () => {
      root.removeEventListener("scroll", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scrollRoot, article, highlights]);

  const labelById = new Map(highlights.map((h) => [h.id, h.comment || stripMarkdown(h.quote)]));
  const matches = (color: HighlightColor) => colorFilter === "all" || color === colorFilter;

  function jump({ ticks }: TickGroup) {
    const matching = ticks.filter((tick) => matches(tick.color));
    const ids = (matching.length > 0 ? matching : ticks).map((tick) => tick.id);
    const next = ids[(ids.indexOf(lastJump.current ?? "") + 1) % ids.length];
    lastJump.current = next;
    onSelectHighlight(next);
  }

  return (
    <div
      role="group"
      aria-label="Highlights in this document"
      // 24px inside the border: the width of a tick's click target.
      className="relative box-content w-6 shrink-0 border-r border-border bg-background select-none"
    >
      {/* Live viewport bracket */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[3px] w-[3px] rounded-full bg-primary transition-[top,height] duration-75"
        style={{
          top: `${layout.viewTop}%`,
          height: `${layout.viewHeight}%`,
          minHeight: "16px",
        }}
      />
      {layout.groups.map((group) => {
        const labels = group.ticks.map((tick) => labelById.get(tick.id) ?? "Highlight");
        return (
          <button
            key={group.ticks[0].id}
            type="button"
            title={labels.join("\n")}
            aria-label={
              labels.length === 1
                ? `Jump to highlight: ${labels[0]}`
                : `Jump through ${labels.length} highlights: ${labels.join("; ")}`
            }
            className="group absolute inset-x-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            style={{ top: group.top, height: group.height }}
            onClick={(event) => {
              jump(group);
              // A mouse click hands the keyboard back to the document; Enter stays here
              // so it can step through the group.
              if (event.detail > 0) focusReader(scrollRoot.current);
            }}
          >
            {group.ticks.map((tick) => (
              <span
                key={tick.id}
                className={cn(
                  "absolute right-[3px] h-[5px] w-2.5 -translate-y-1/2 rounded-[2px] transition-opacity group-hover:scale-x-110",
                  HIGHLIGHT_SOLID[tick.color],
                  !matches(tick.color) && "opacity-20",
                )}
                style={{ top: tick.at * layout.height - group.top }}
              />
            ))}
          </button>
        );
      })}
    </div>
  );
}
