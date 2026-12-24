import { cn } from "@/lib/utils";
import type { WindowFrame } from "../platform/types";
import { WindowControls } from "./WindowControls";

/** The app name, then the open document's name when there is one. */
export function WindowTitle({
  fileName,
  className,
}: {
  fileName: string | null;
  className?: string;
}) {
  // pointer-events-none lets a drag on the text move the window.
  return (
    <span
      className={cn("pointer-events-none flex min-w-0 items-center gap-1.5 select-none", className)}
    >
      <span className="shrink-0 font-medium">mdgloss</span>
      {fileName && (
        <>
          <span className="shrink-0 text-muted-foreground" aria-hidden>
            —
          </span>
          <span className="min-w-0 truncate text-muted-foreground">{fileName}</span>
        </>
      )}
    </span>
  );
}

/**
 * The window's title bar where the app draws its own (Windows) and no header
 * takes its place: the Gloss Rail layout and focus mode. The classic header
 * carries the title and window buttons itself.
 */
export function TitleBar({ frame, fileName }: { frame: WindowFrame; fileName: string | null }) {
  return (
    <div
      data-tauri-drag-region
      className="flex h-8 shrink-0 items-center border-b bg-background pl-3"
    >
      <WindowTitle fileName={fileName} className="text-xs" />
      <WindowControls frame={frame} className="ml-auto" />
    </div>
  );
}
