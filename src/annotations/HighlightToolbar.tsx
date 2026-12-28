import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, MessageSquare, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isTextEntry } from "@/lib/keys";
import { cn } from "@/lib/utils";
import { COLOR_NAMES, HIGHLIGHT_FILL } from "./colors";
import { HIGHLIGHT_COLORS, type HighlightColor } from "./types";

const EDGE_MARGIN = 8;

interface HighlightToolbarProps {
  /** The selection or highlight to sit above, in viewport coordinates. */
  anchor: DOMRect;
  /** The colour of the highlight being edited; absent for a new selection. */
  color?: HighlightColor;
  onPick: (color: HighlightColor) => void;
  /** Whether the highlight being edited has a comment. */
  commented?: boolean;
  onComment: () => void;
  /** Shown only when editing an existing highlight. */
  onDelete?: () => void;
  /** Opened with the keyboard: the first button to press takes the focus. */
  autoFocus?: boolean;
  onDismiss: () => void;
}

/**
 * The floating toolbar above a selection or a clicked highlight
 * (docs/DESIGN.md section 8). Keys: 1–4 pick a colour, C comments, Delete removes,
 * Esc closes. Keys typed into a text field are left alone.
 */
export function HighlightToolbar({
  anchor,
  color,
  onPick,
  commented,
  onComment,
  onDelete,
  autoFocus,
  onDismiss,
}: HighlightToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [halfWidth, setHalfWidth] = useState(110);

  useLayoutEffect(() => {
    const el = toolbarRef.current;
    if (!el) return;
    const measure = () => setHalfWidth(el.offsetWidth / 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // The current colour, so pressing Enter again changes nothing.
    if (autoFocus) toolbarRef.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus();
  }, [autoFocus]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || isTextEntry(event.target)) return;
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && HIGHLIGHT_COLORS[index]) {
        event.preventDefault();
        onPick(HIGHLIGHT_COLORS[index]);
      } else if (event.key === "c" || event.key === "C") {
        event.preventDefault();
        onComment();
      } else if (event.key === "Escape") {
        onDismiss();
      } else if (onDelete && (event.key === "Delete" || event.key === "Backspace")) {
        event.preventDefault();
        onDelete();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPick, onComment, onDelete, onDismiss]);

  // Above the anchor, or below it when there's no room at the top of the window.
  const above = anchor.top > 56;
  const minLeft = halfWidth + EDGE_MARGIN;
  const maxLeft = Math.max(minLeft, window.innerWidth - halfWidth - EDGE_MARGIN);
  const style = {
    left: Math.max(minLeft, Math.min(anchor.left + anchor.width / 2, maxLeft)),
    top: above ? anchor.top - 8 : anchor.bottom + 8,
  };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={onDelete ? "Edit highlight" : "Highlight selection"}
      className={cn(
        "fixed z-50 flex items-center gap-1 rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
        "-translate-x-1/2",
        above && "-translate-y-full",
      )}
      style={style}
      // Keep the text selection (and focus in the document) while clicking.
      onMouseDown={(event) => event.preventDefault()}
    >
      {HIGHLIGHT_COLORS.map((option, i) => (
        <Tooltip key={option}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={COLOR_NAMES[option]}
              aria-pressed={option === color}
              onClick={() => onPick(option)}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border border-foreground/20",
                  HIGHLIGHT_FILL[option],
                )}
              >
                {option === color && <Check className="size-3" />}
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {COLOR_NAMES[option]} <Kbd>{i + 1}</Kbd>
          </TooltipContent>
        </Tooltip>
      ))}
      <Separator orientation="vertical" className="mx-0.5 h-5 self-center" />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={commented ? "Edit comment" : "Comment"}
            aria-pressed={commented}
            onClick={onComment}
          >
            <MessageSquare className={cn(commented && "fill-current")} />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {commented ? "Edit comment" : "Comment"} <Kbd>C</Kbd>
        </TooltipContent>
      </Tooltip>
      {onDelete && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="Delete highlight"
              onClick={onDelete}
            >
              <Trash2 />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Delete <Kbd>Del</Kbd>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
