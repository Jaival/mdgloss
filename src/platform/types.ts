import type { AnnotationStore } from "../annotations/store";
import type { FileSystem } from "../fs/types";

/** What was open when the app last closed. */
export interface LastOpen {
  folder: string | null;
  file: string | null;
}

/**
 * Everything App needs from where it runs: the desktop app (platform/tauri.ts)
 * or the web demo (platform/demo.ts).
 */
export interface Platform {
  fs: FileSystem;
  annotationStore: AnnotationStore;
  /** Asks for a markdown file; null when cancelled. */
  pickFile(): Promise<string | null>;
  /** Asks for a folder; null when cancelled. */
  pickFolder(): Promise<string | null>;
  restoreOpen(): Promise<LastOpen>;
  rememberOpen(open: LastOpen): Promise<void>;
  /**
   * Makes the images a document links to loadable. Returns the files found for
   * its Obsidian embeds, keyed by the rendered img src.
   */
  allowImages(docPath: string, content: string): Promise<Map<string, string>>;
  /** A URL the webview can load a local file from. */
  fileSrc(path: string): string;
  openUrl(url: string): Promise<void>;
  /** Shows a file in the system file manager. */
  reveal(path: string): Promise<void>;
  /** Whether the app checks for and installs updates (see useUpdate). */
  updates: boolean;
}
