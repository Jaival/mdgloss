import { Copy, Minus, Square, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { WindowFrame } from "../platform/types";

const BUTTON =
  "inline-flex h-full w-11 items-center justify-center text-foreground/80 outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 [&_svg]:size-4 [&_svg]:stroke-[1.25]";

/**
 * Minimise, maximise and close, drawn by the app where the OS frame is off
 * (Windows). Close turns red on hover, as the native button does.
 */
export function WindowControls({ frame, className }: { frame: WindowFrame; className?: string }) {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    let live = true;
    let stop: (() => void) | undefined;
    const sync = () => void frame.isMaximized().then((value) => live && setMaximized(value));
    sync();
    void frame.onResized(sync).then((unlisten) => {
      if (live) stop = unlisten;
      else unlisten();
    });
    return () => {
      live = false;
      stop?.();
    };
  }, [frame]);

  return (
    <div className={cn("flex shrink-0 self-stretch", className)}>
      <button
        type="button"
        className={BUTTON}
        aria-label="Minimise"
        title="Minimise"
        onClick={() => void frame.minimize()}
      >
        <Minus />
      </button>
      <button
        type="button"
        className={cn(BUTTON, "[&_svg]:size-3.5")}
        aria-label={maximized ? "Restore" : "Maximise"}
        title={maximized ? "Restore" : "Maximise"}
        onClick={() => void frame.toggleMaximize()}
      >
        {maximized ? <Copy className="-scale-x-100" /> : <Square />}
      </button>
      <button
        type="button"
        className={cn(
          BUTTON,
          "hover:bg-[#c42b1c] hover:text-white focus-visible:bg-[#c42b1c] focus-visible:text-white",
        )}
        aria-label="Close"
        title="Close"
        onClick={() => void frame.close()}
      >
        <X />
      </button>
    </div>
  );
}
