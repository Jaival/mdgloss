import { Ellipsis, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { HIGHLIGHT_BORDER } from "./colors";
import { formatDate, stripMarkdown } from "./format";
import type { Highlight } from "./types";

interface OrphanListProps {
  /** Highlights whose text couldn't be found in the file (docs/DESIGN.md section 8). */
  orphaned: Highlight[];
  onDelete: (id: string) => void;
}

/**
 * The "Text not found" list: the quote, comment and date of each orphaned highlight,
 * set like a comment in the Gloss Rail margin, with a menu to delete it. Shown in the highlights list, the margin and the header's "not found" chip.
 */
export function OrphanList({ orphaned, onDelete }: OrphanListProps) {
  return (
    <>
      <p className="px-1 pb-2 text-xs text-muted-foreground">
        The file changed and these quotes are no longer in it.
      </p>
      <ul className="flex flex-col gap-2">
        {orphaned.map((h) => (
          <li
            key={h.id}
            className={cn(
              "relative flex flex-col gap-1 rounded-r-sm border-l-2 bg-muted py-2 pr-9 pl-2.5 text-[13px] leading-snug",
              HIGHLIGHT_BORDER[h.color],
            )}
          >
            <span className="line-clamp-3 text-xs text-muted-foreground">
              {stripMarkdown(h.quote)}
            </span>
            {h.comment && <span className="whitespace-pre-wrap">{h.comment}</span>}
            <time dateTime={h.updated} className="text-[11px] text-muted-foreground">
              {formatDate(h.updated)}
            </time>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-1 right-1 size-7"
                  aria-label="Highlight actions"
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onSelect={() => onDelete(h.id)}>
                  <Trash2 />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
    </>
  );
}
