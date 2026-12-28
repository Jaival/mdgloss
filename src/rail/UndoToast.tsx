import { RotateCcw, X } from "lucide-react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { MOD_KEY } from "@/lib/keys";

interface UndoToastProps {
  onUndo: () => void;
  onDismiss: () => void;
}

/**
 * Recoverable delete bar (Ctrl/Cmd+Z) shown after deleting a highlight.
 */
export function UndoToast({ onUndo, onDismiss }: UndoToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-4 z-[60] flex justify-center"
    >
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground shadow-md">
        <span>Highlight deleted</span>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onUndo}
        >
          <RotateCcw className="size-3" aria-hidden />
          <span>Undo</span>
          <KbdGroup className="ml-0.5">
            <Kbd className="bg-primary-foreground/15 text-primary-foreground">{MOD_KEY}</Kbd>
            <Kbd className="bg-primary-foreground/15 text-primary-foreground">Z</Kbd>
          </KbdGroup>
        </button>
        <button
          type="button"
          aria-label="Dismiss"
          className="flex size-5 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onDismiss}
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
