import { useRef, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { HIGHLIGHT_SOLID } from "../annotations/colors";
import { stripMarkdown } from "../annotations/format";
import type { Highlight, HighlightColor } from "../annotations/types";
import { focusReader } from "./reader";
import type { TickGroup } from "./reading";

interface TickButtonsProps {
  groups: TickGroup[];
  /** The height in px of the track the groups were made for. */
  height: number;
  highlights: Highlight[];
  /** Ticks of the other colours are faint, and skipped where a target has both. */
  colorFilter?: HighlightColor | "all";
  scrollRoot: RefObject<HTMLElement | null>;
  onSelect: (id: string) => void;
  /** The shape of one tick, and its place across the track. */
  tickClassName: string;
}

/**
 * The highlight ticks on a track (the Gloss Spine, and focus mode's right edge).
 * Ticks too close to click apart share one target, which goes to the next of
 * its highlights on each click. The track places them, so it must be positioned.
 */
export function TickButtons({
  groups,
  height,
  highlights,
  colorFilter = "all",
  scrollRoot,
  onSelect,
  tickClassName,
}: TickButtonsProps) {
  /** The last highlight gone to from here, so the next click in its group moves on. */
  const lastJump = useRef<string | null>(null);
  const labelById = new Map(highlights.map((h) => [h.id, h.comment || stripMarkdown(h.quote)]));
  const matches = (color: HighlightColor) => colorFilter === "all" || color === colorFilter;

  function jump({ ticks }: TickGroup) {
    const matching = ticks.filter((tick) => matches(tick.color));
    const ids = (matching.length > 0 ? matching : ticks).map((tick) => tick.id);
    const next = ids[(ids.indexOf(lastJump.current ?? "") + 1) % ids.length];
    lastJump.current = next;
    onSelect(next);
  }

  return groups.map((group) => {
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
        className="group pointer-events-auto absolute inset-x-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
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
              "absolute -translate-y-1/2 transition-opacity group-hover:scale-x-110",
              tickClassName,
              HIGHLIGHT_SOLID[tick.color],
              !matches(tick.color) && "opacity-20",
            )}
            style={{ top: tick.at * height - group.top }}
          />
        ))}
      </button>
    );
  });
}
