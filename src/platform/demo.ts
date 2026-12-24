import { SidecarStore } from "../annotations/store";
import { DEMO_ROOT, sampleFiles } from "../demo/samples";
import { DemoFileSystem } from "../fs/demo";
import type { Platform } from "./types";

const LAST_FILE_KEY = "mdgloss.demo.lastFile";

const fs = new DemoFileSystem(sampleFiles(), localStorage);

/**
 * The web demo: the sample folder in memory, with changes kept in this
 * browser's localStorage. It always opens the sample folder.
 */
export const demoPlatform: Platform = {
  fs,
  annotationStore: new SidecarStore(fs),
  pickFile: async () => {
    throw new Error("The demo opens its sample documents only.");
  },
  pickFolder: async () => DEMO_ROOT,
  restoreOpen: async () => ({ folder: DEMO_ROOT, file: localStorage.getItem(LAST_FILE_KEY) }),
  rememberOpen: async ({ file }) => {
    if (file) localStorage.setItem(LAST_FILE_KEY, file);
    else localStorage.removeItem(LAST_FILE_KEY);
  },
  // The samples link no local images.
  allowImages: async () => new Map(),
  fileSrc: (path) => path,
  openUrl: async (url) => void window.open(url, "_blank", "noopener"),
  reveal: async () => {
    throw new Error("The demo has no file manager.");
  },
  updates: false,
  setTitle: async (title) => {
    document.title = title;
  },
  windowFrame: null,
};
