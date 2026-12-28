import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { appDataDir } from "@tauri-apps/api/path";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open } from "@tauri-apps/plugin-dialog";
import { openUrl, revealItemInDir } from "@tauri-apps/plugin-opener";
import { AppDataStore, LocalAnnotationStore, SidecarStore } from "../annotations/store";
import { joinPath } from "../fs/path";
import { TauriFileSystem } from "../fs/tauri";
import { imageSources } from "../markdown/pipeline";
import { resolveImage } from "../markdown/links";
import type { LastOpen, Platform } from "./types";

const fs = new TauriFileSystem();
const appWindow = getCurrentWindow();

/** The desktop app. */
export const tauriPlatform: Platform = {
  fs,
  /** Annotations in each file's .mdgloss sidecar, or the app's data folder when that can't be written. */
  annotationStore: new LocalAnnotationStore(
    new SidecarStore(fs, (document) => invoke("allow_sidecar", { document })),
    new AppDataStore(fs, async () => joinPath(await appDataDir(), "annotations")),
  ),
  pickFile: () =>
    open({
      multiple: false,
      directory: false,
      filters: [{ name: "Markdown", extensions: ["md", "markdown"] }],
    }),
  // recursive: true grants access to subfolders, not just the picked folder itself.
  pickFolder: () => open({ multiple: false, directory: true, recursive: true }),
  // Paths that have gone since are dropped in Rust (see restore_open in lib.rs).
  restoreOpen: () => invoke<LastOpen>("restore_open"),
  rememberOpen: (last) => invoke("remember_open", { ...last }),
  allowImages,
  fileSrc: convertFileSrc,
  openUrl,
  reveal: revealItemInDir,
  updates: true,
  setTitle: (title) => appWindow.setTitle(title),
  // Only Windows turns the OS frame off (tauri.windows.conf.json); macOS and Linux keep theirs.
  windowFrame: /windows/i.test(navigator.userAgent)
    ? {
        minimize: () => appWindow.minimize(),
        toggleMaximize: () => appWindow.toggleMaximize(),
        close: () => appWindow.close(),
        isMaximized: () => appWindow.isMaximized(),
        onResized: (callback) => appWindow.onResized(callback),
      }
    : null,
};

/** The renderer URL-encodes srcs ("a%20b.png"); the vault search needs the file name. */
function decodeEmbed(src: string): string {
  try {
    return decodeURIComponent(src);
  } catch {
    return src;
  }
}

/**
 * Opening a single file only lets the asset protocol load that file, so grant the
 * images it links to before rendering, and find the files behind its Obsidian
 * embeds. A failure only costs images, not the document.
 */
async function allowImages(docPath: string, content: string): Promise<Map<string, string>> {
  const { paths, embeds } = imageSources(content);
  const images = paths
    .map((src) => resolveImage(docPath, src))
    .filter((image) => image.type === "file")
    .map((image) => image.url);
  if (images.length === 0 && embeds.length === 0) return new Map();
  try {
    const found = await invoke<(string | null)[]>("allow_document_images", {
      document: docPath,
      images,
      embeds: embeds.map(decodeEmbed),
    });
    return new Map(
      embeds.flatMap((src, i) => (found[i] ? [[src, found[i]] as [string, string]] : [])),
    );
  } catch (e) {
    console.error(`Could not allow images for ${docPath}`, e);
    return new Map();
  }
}
