import { useEffect, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { HIGHLIGHT_SOLID } from "../annotations/colors";
import { stripMarkdown } from "../annotations/format";
import type { Highlight, HighlightColor } from "../annotations/types";
import { tickPositions, type Tick } from "../focus/reading";

interface GlossSpineProps {
  highlights: Highlight[];
  colorFilter: HighlightColor | "all";
  scrollRoot: RefObject<HTMLElement | null>;
  article: RefObject<HTMLElement | null>;
  onSelectHighlight: (id: string) => void;
}

interface ViewportMetrics {
  topPct: number;
  heightPct: number;
}

/**
 * 18px vertical Gloss Spine (docs/DESIGN.md section 5): live viewport bracket
 * in --primary and clickable proportional colored ticks for every highlight.
 */
export function GlossSpine({
  highlights,
  colorFilter,
  scrollRoot,
  article,
  onSelectHighlight,
}: GlossSpineProps) {
  const [ticks, setTicks] = useState<Tick[]>([]);
  const [viewport, setViewport] = useState<ViewportMetrics>({ topPct: 0, heightPct: 100 });

  useEffect(() => {
    const root = scrollRoot.current;
    const doc = article.current;
    if (!root || !doc) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const scrollHeight = Math.max(1, root.scrollHeight);
      const heightPct = Math.min(100, Math.max(4, (root.clientHeight / scrollHeight) * 100));
      const maxTop = Math.max(0, 100 - heightPct);
      const topPct = Math.min(maxTop, Math.max(0, (root.scrollTop / scrollHeight) * 100));
      setViewport({ topPct, heightPct });

      const origin = root.getBoundingClientRect().top - root.scrollTop;
      const items = highlights.flatMap((h) => {
        const mark = doc.querySelector(`mark[data-highlight="${CSS.escape(h.id)}"]`);
        return mark
          ? [{ id: h.id, color: h.color, top: mark.getBoundingClientRect().top - origin }]
          : [];
      });
      setTicks(tickPositions(items, scrollHeight));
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

  const quoteById = new Map(highlights.map((h) => [h.id, h.comment || stripMarkdown(h.quote)]));

  return (
    <div
      aria-label="Gloss spine"
      className="relative w-[18px] shrink-0 border-r border-border bg-background select-none"
    >
      {/* Live viewport bracket */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[2px] w-[3px] rounded-full bg-primary transition-[top,height] duration-75"
        style={{
          top: `${viewport.topPct}%`,
          height: `${viewport.heightPct}%`,
          minHeight: "16px",
        }}
      />
      {/* Proportional clickable highlight ticks */}
      {ticks.map((tick) => {
        const dimmed = colorFilter !== "all" && tick.color !== colorFilter;
        const label = quoteById.get(tick.id) ?? "Highlight";
        return (
          <button
            key={tick.id}
            type="button"
            title={label}
            aria-label={`Jump to highlight: ${label}`}
            className="group absolute inset-x-0 flex h-4 -translate-y-1/2 items-center justify-end pr-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ top: `${tick.at * 100}%` }}
            onClick={() => onSelectHighlight(tick.id)}
          >
            <span
              className={cn(
                "block h-[5px] w-2 rounded-[2px] transition-opacity group-hover:scale-x-110",
                HIGHLIGHT_SOLID[tick.color],
                dimmed && "opacity-20",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
