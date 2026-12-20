import { HardDrive, Unlink } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { HIGHLIGHT_SOLID } from "../annotations/colors";
import { HIGHLIGHT_COLORS, type Highlight, type HighlightColor } from "../annotations/types";
import { breadcrumb, countLabel } from "../header/breadcrumb";

const COLOR_LABELS: Record<HighlightColor, string> = {
  yellow: "Yellow",
  green: "Green",
  pink: "Pink",
  purple: "Purple",
};

interface DocumentMastheadProps {
  path: string;
  root: string | null;
  words: number;
  appStorage: boolean;
  error: string | null;
  highlights: Highlight[];
  orphanedCount: number;
  colorFilter: HighlightColor | "all";
  onColorFilterChange: (filter: HighlightColor | "all") => void;
  marginTab: "notes" | "orphans";
  onToggleOrphans: () => void;
}

/**
 * Document masthead for the Gloss Rail layout (docs/DESIGN.md section 5):
 * breadcrumb, reading metadata, interactive highlight-color filter pills,
 * and an inline orphan pill switching the right margin between notes and orphans.
 */
export function DocumentMasthead({
  path,
  root,
  words,
  appStorage,
  error,
  highlights,
  orphanedCount,
  colorFilter,
  onColorFilterChange,
  marginTab,
  onToggleOrphans,
}: DocumentMastheadProps) {
  const crumb = breadcrumb(path, root);
  const readMinutes = Math.max(1, Math.round(words / 230));
  const counts: Record<HighlightColor, number> = {
    yellow: 0,
    green: 0,
    pink: 0,
    purple: 0,
  };
  for (const h of highlights) counts[h.color]++;
  const showFilterBar = highlights.length > 0 || orphanedCount > 0;

  return (
    <header className="mx-auto max-w-[calc(var(--reader-measure)+4rem)] px-6 pt-8 pb-2 sm:px-8">
      <div
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        title={path}
      >
        {crumb.folders.length > 0 && (
          <>
            <strong className="font-semibold text-primary">{crumb.folders.join(" / ")}</strong>
            <span aria-hidden>/</span>
          </>
        )}
        <span className="font-medium text-foreground">{crumb.file}</span>
        <span aria-hidden>·</span>
        <span>{readMinutes} min read</span>
        {appStorage && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                className="inline-flex items-center text-muted-foreground"
                tabIndex={0}
                aria-label="Annotations kept in app storage"
              >
                <HardDrive className="size-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-64">
              This file&apos;s folder can&apos;t be written, so its annotations are kept in the
              app&apos;s own storage instead of a .mdgloss folder next to it.
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs text-destructive"
        >
          {error}
        </p>
      )}

      {showFilterBar && (
        <div
          role="group"
          aria-label="Filter highlights"
          className="mt-3 flex flex-wrap items-center gap-1.5 border-b border-border pb-3"
        >
          {highlights.length > 0 && (
            <>
              <button
                type="button"
                aria-pressed={colorFilter === "all" && marginTab === "notes"}
                className={cn(
                  "inline-flex min-h-6 items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                  colorFilter === "all" &&
                    marginTab === "notes" &&
                    "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
                )}
                onClick={() => onColorFilterChange("all")}
              >
                All {highlights.length}
              </button>
              {HIGHLIGHT_COLORS.filter((c) => counts[c] > 0).map((color) => {
                const active = colorFilter === color && marginTab === "notes";
                return (
                  <button
                    key={color}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${COLOR_LABELS[color]} highlights (${counts[color]})`}
                    className={cn(
                      "inline-flex min-h-6 items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                      active &&
                        "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
                    )}
                    onClick={() => onColorFilterChange(color)}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-2 rounded-full",
                        active ? "ring-1 ring-primary-foreground/60" : "",
                        HIGHLIGHT_SOLID[color],
                      )}
                    />
                    <span className="tabular-nums">{counts[color]}</span>
                  </button>
                );
              })}
            </>
          )}

          {orphanedCount > 0 && (
            <button
              type="button"
              aria-pressed={marginTab === "orphans"}
              className={cn(
                "ml-auto inline-flex min-h-6 items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                marginTab === "orphans" &&
                  "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
              )}
              onClick={onToggleOrphans}
            >
              <Unlink className="size-3" aria-hidden />
              <span>{countLabel(orphanedCount, "orphan", "orphans")}</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
