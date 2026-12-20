import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { MOD_KEY } from "@/lib/keys";
import { countLabel } from "../header/breadcrumb";

interface CommandDockProps {
  fileName: string | null;
  highlightCount: number;
  orphanedCount: number;
  onOpenPalette: () => void;
  onOpenNotes: () => void;
}

/**
 * Quiet floating bottom command dock for the Gloss Rail layout (docs/DESIGN.md section 5).
 */
export function CommandDock({
  fileName,
  highlightCount,
  orphanedCount,
  onOpenPalette,
  onOpenNotes,
}: CommandDockProps) {
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
      <div className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border border-border bg-sidebar/95 px-3 py-1.5 text-xs text-sidebar-foreground shadow-md backdrop-blur-sm">
        <strong className="min-w-0 truncate font-medium">{fileName ?? "mdgloss"}</strong>
        {fileName && (
          <button
            type="button"
            className="shrink-0 rounded-full px-1.5 py-0.5 text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onClick={onOpenNotes}
          >
            {countLabel(highlightCount, "gloss", "glosses")}
            {orphanedCount > 0 && ` · ${countLabel(orphanedCount, "orphan", "orphans")}`}
          </button>
        )}
        <button
          type="button"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onOpenPalette}
        >
          <span>Jump</span>
          <KbdGroup>
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </button>
      </div>
    </div>
  );
}
