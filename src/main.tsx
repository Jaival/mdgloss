import React from "react";
import ReactDOM from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import App from "./App";
// The default fonts load at startup; the others load when chosen (src/fonts/catalog.ts).
import "./assets/fonts/obel-mono/obel-mono.css";
import "@fontsource-variable/ibm-plex-sans";
import "@fontsource-variable/ibm-plex-sans/wght-italic.css";
import "./index.css";

// `vite --mode demo` builds the web demo; its sample files replace the desktop's.
const platform =
  import.meta.env.MODE === "demo"
    ? (await import("./platform/demo")).demoPlatform
    : (await import("./platform/tauri")).tauriPlatform;

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <TooltipProvider>
      <App platform={platform} />
    </TooltipProvider>
  </React.StrictMode>,
);
