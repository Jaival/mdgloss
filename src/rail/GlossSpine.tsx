import { useEffect, useState, type RefObject } from "react";
import type { Highlight, HighlightColor } from "../annotations/types";
import { groupTicks, tickPositions, type TickGroup } from "../focus/reading";
import { TickButtons } from "../focus/TickButtons";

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
 * document.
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
      <TickButtons
        groups={layout.groups}
        height={layout.height}
        highlights={highlights}
        colorFilter={colorFilter}
        scrollRoot={scrollRoot}
        onSelect={onSelectHighlight}
        tickClassName="right-[3px] h-[5px] w-2.5 rounded-[2px]"
      />
    </div>
  );
}
