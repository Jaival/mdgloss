import { baseName, joinPath } from "../fs/path";
import type { FileSystem, Unsubscribe } from "../fs/types";
import { emptyAnnotations, parseAnnotations, serializeAnnotations } from "./format";
import { mergeAnnotations } from "./merge";
import { sidecarPath } from "./sidecar";
import type { AnnotationFile } from "./types";

/** "sidecar": the .mdgloss folder next to the file. "app": the app's own storage. */
export type StorageLocation = "sidecar" | "app";

/** The result of a save: where it went, and what was written. */
export interface Saved {
  location: StorageLocation;
  /** `annotations` merged with changes made elsewhere since `base`. */
  file: AnnotationFile;
}

/** Where a markdown file's annotations are read from and written to. */
export interface AnnotationStore {
  /** Throws if the stored file exists but can't be read safely; see parseAnnotations. */
  load(markdownPath: string): Promise<AnnotationFile>;
  /** `base` is the file `annotations` was changed from, to merge changes made elsewhere. */
  save(markdownPath: string, annotations: AnnotationFile, base: AnnotationFile): Promise<Saved>;
  /**
   * Calls `onChange` when the stored file changes on disk, by this app or
   * anything else, so the caller can load it again.
   */
  watch(markdownPath: string, onChange: () => void): Unsubscribe;
}

/**
 * Keeps annotations in `.mdgloss/<name>.json` next to each markdown file, so
 * they travel with the folder. `allow` runs before each access, to grant the
 * hidden folder (see allow_sidecar in src-tauri).
 *
 * The sidecar can change while the file is open (sync, `git pull`, another
 * window), so each save re-reads it and merges (see mergeAnnotations). Saves
 * write a temporary file and rename it over the sidecar, so a crash or a sync
 * client never sees half a file.
 */
export class SidecarStore implements AnnotationStore {
  constructor(
    private fs: FileSystem,
    private allow: (markdownPath: string) => Promise<void> = async () => {},
  ) {}

  async load(markdownPath: string): Promise<AnnotationFile> {
    await this.allow(markdownPath);
    const path = this.pathFor(markdownPath);
    if (!(await this.fs.exists(path))) return emptyAnnotations(baseName(markdownPath));
    return parseAnnotations(await this.fs.readFile(path));
  }

  async save(
    markdownPath: string,
    annotations: AnnotationFile,
    base: AnnotationFile,
  ): Promise<Saved> {
    await this.allow(markdownPath);
    const path = this.pathFor(markdownPath);
    // A sidecar removed elsewhere isn't taken as deleting every highlight.
    const file = (await this.fs.exists(path))
      ? mergeAnnotations(base, annotations, parseAnnotations(await this.fs.readFile(path)))
      : annotations;
    await this.fs.createDir(folderOf(path));
    const temp = `${path}.tmp`;
    await this.fs.writeFile(temp, serializeAnnotations(file));
    await this.fs.rename(temp, path);
    return { location: "sidecar", file };
  }

  /**
   * Watches the .mdgloss folder, not the sidecar itself: saves replace the
   * file by renaming, which a watcher on the file would lose. A folder that
   * doesn't exist yet isn't watched; watch again after the first save.
   */
  watch(markdownPath: string, onChange: () => void): Unsubscribe {
    const path = this.pathFor(markdownPath);
    const normalized = path.replace(/\\/g, "/");
    let stopped = false;
    let unwatch: Unsubscribe | undefined;
    this.allow(markdownPath)
      .then(() => this.fs.exists(folderOf(path)))
      .then((exists) => {
        if (stopped || !exists) return;
        unwatch = this.fs.watch(folderOf(path), (event) => {
          // A removed sidecar isn't taken as deleting every highlight (see save).
          if (event.kind !== "removed" && event.path.replace(/\\/g, "/") === normalized) {
            onChange();
          }
        });
      })
      .catch((e: unknown) => console.error(`Could not watch the sidecar of ${markdownPath}`, e));
    return () => {
      stopped = true;
      unwatch?.();
    };
  }

  /** sidecarPath uses "/", which Windows accepts too; keep the folder's own style. */
  private pathFor(markdownPath: string): string {
    const path = sidecarPath(markdownPath);
    return markdownPath.includes("\\") ? path.replace(/\//g, "\\") : path;
  }
}

/**
 * Keeps annotations in the app's data folder, for files whose folder can't be
 * written. Each file is named after a hash of the markdown file's absolute
 * path, and records that path so it can be read by a person.
 */
export class AppDataStore implements AnnotationStore {
  constructor(
    private fs: FileSystem,
    /** The folder to keep annotation files in, such as $APPDATA/annotations. */
    private dir: () => Promise<string>,
  ) {}

  async load(markdownPath: string): Promise<AnnotationFile> {
    const path = await this.pathFor(markdownPath);
    if (!(await this.fs.exists(path))) return emptyAnnotations(baseName(markdownPath));
    return parseAnnotations(await this.fs.readFile(path));
  }

  /** App storage belongs to this device, so there is nothing to merge. */
  async save(markdownPath: string, annotations: AnnotationFile): Promise<Saved> {
    const dir = await this.dir();
    await this.fs.createDir(dir);
    const path = joinPath(dir, await fileNameFor(markdownPath));
    await this.fs.writeFile(path, serializeAnnotations({ ...annotations, path: markdownPath }));
    return { location: "app", file: annotations };
  }

  /** Only this app writes app storage, so there is nothing to watch for. */
  watch(): Unsubscribe {
    return () => {};
  }

  private async pathFor(markdownPath: string): Promise<string> {
    return joinPath(await this.dir(), await fileNameFor(markdownPath));
  }
}

/**
 * A file's annotations live in its sidecar, whether the file was opened on its
 * own or inside a folder, so both ways show the same highlights. App storage
 * is the fallback for when the sidecar can't be written (a read-only folder).
 *
 * Highlights found in app storage are shown along with the sidecar's, and
 * moved into the sidecar on the next save. App storage is then emptied, so a
 * highlight deleted later doesn't come back from there. A highlight in both
 * places was changed while the sidecar couldn't be written, so the later
 * `updated` wins.
 */
export class LocalAnnotationStore implements AnnotationStore {
  /**
   * Per file with changes in app storage that still need moving, what the
   * sidecar held before them. That is their base in the merge: the file the
   * caller changed has them already, so they would look undone on disk.
   */
  private pending = new Map<string, AnnotationFile>();

  constructor(
    private sidecar: AnnotationStore,
    private app: AnnotationStore,
  ) {}

  async load(markdownPath: string): Promise<AnnotationFile> {
    const file = await this.sidecar.load(markdownPath);
    const stored = await this.app.load(markdownPath).catch((e: unknown) => {
      // The sidecar is the main copy; a broken fallback file shouldn't hide it.
      console.error(`Could not read app-storage annotations for ${markdownPath}`, e);
      return null;
    });
    if (!stored || stored.highlights.length === 0) {
      this.pending.delete(markdownPath);
      return file;
    }

    this.pending.set(markdownPath, file);
    const fromApp = new Map(stored.highlights.map((h) => [h.id, h]));
    const highlights = file.highlights.map((h) => {
      const other = fromApp.get(h.id);
      fromApp.delete(h.id);
      return other && other.updated > h.updated ? other : h;
    });
    return { ...file, highlights: [...highlights, ...fromApp.values()] };
  }

  async save(
    markdownPath: string,
    annotations: AnnotationFile,
    base: AnnotationFile,
  ): Promise<Saved> {
    const inSidecar = this.pending.get(markdownPath);
    let saved: Saved;
    try {
      saved = await this.sidecar.save(markdownPath, annotations, inSidecar ?? base);
    } catch (e) {
      console.warn(`Could not write the sidecar for ${markdownPath}; using app storage`, e);
      this.pending.set(markdownPath, inSidecar ?? base);
      return this.app.save(markdownPath, annotations, base);
    }
    if (inSidecar) {
      const moved = { ...emptyAnnotations(baseName(markdownPath)), movedTo: "sidecar" };
      await this.app.save(markdownPath, moved, moved);
      this.pending.delete(markdownPath);
    }
    return saved;
  }

  /** The sidecar is the copy that other devices and windows change. */
  watch(markdownPath: string, onChange: () => void): Unsubscribe {
    return this.sidecar.watch(markdownPath, onChange);
  }
}

function folderOf(path: string): string {
  return path.slice(0, Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")));
}

async function fileNameFor(markdownPath: string): Promise<string> {
  const bytes = new TextEncoder().encode(markdownPath);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex}.json`;
}
