import { baseName, joinPath } from "./path";
import type { ChangeEvent, Entry, FileSystem, Unsubscribe } from "./types";

/** Where the demo keeps the files it wrote, so highlights survive a page reload. */
export const DEMO_STORAGE_KEY = "mdgloss.demo.files";

/** The part of Web Storage the demo uses; localStorage in the web demo. */
export type DemoStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * In-memory file system for the web demo. It starts with the sample files
 * (paths with "/", such as "/demo/welcome.md"); folders are implied by the
 * files in them. Writes and removals are kept in `storage` on top of the
 * samples, so a reload shows the same files.
 *
 * Watchers get events after the change, in a later task, as a native
 * watcher would.
 */
export class DemoFileSystem implements FileSystem {
  private files = new Map<string, string>();
  private dirs = new Set<string>();
  private watchers = new Set<{ path: string; onChange: (event: ChangeEvent) => void }>();

  constructor(
    samples: Record<string, string>,
    private storage: DemoStorage | null = null,
  ) {
    for (const [path, content] of Object.entries(samples)) this.put(path, content);
    // null marks a sample file that was removed.
    for (const [path, content] of Object.entries(this.stored())) {
      if (content === null) this.files.delete(path);
      else this.put(path, content);
    }
  }

  async readFile(path: string): Promise<string> {
    const content = this.files.get(path);
    if (content === undefined) throw new Error(`No such file: ${path}`);
    return content;
  }

  async writeFile(path: string, content: string): Promise<void> {
    if (!this.dirs.has(parentOf(path))) throw new Error(`No such folder: ${parentOf(path)}`);
    if (this.dirs.has(path)) throw new Error(`Is a folder: ${path}`);
    const kind = this.files.has(path) ? "modified" : "created";
    this.put(path, content);
    this.persist({ [path]: content });
    this.emit({ path, kind });
  }

  async rename(from: string, to: string): Promise<void> {
    const content = await this.readFile(from);
    if (!this.dirs.has(parentOf(to))) throw new Error(`No such folder: ${parentOf(to)}`);
    const kind = this.files.has(to) ? "modified" : "created";
    this.files.delete(from);
    this.put(to, content);
    this.persist({ [from]: null, [to]: content });
    this.emit({ path: from, kind: "removed" });
    this.emit({ path: to, kind });
  }

  async listDir(path: string): Promise<Entry[]> {
    if (!this.dirs.has(path)) throw new Error(`No such folder: ${path}`);
    const children = new Map<string, Entry["kind"]>();
    for (const file of this.files.keys()) {
      if (parentOf(file) === path) children.set(file, "file");
    }
    for (const dir of this.dirs) {
      if (dir !== path && parentOf(dir) === path) children.set(dir, "directory");
    }
    return [...children].map(([child, kind]) => ({ path: child, name: baseName(child), kind }));
  }

  async exists(path: string): Promise<boolean> {
    return this.files.has(path) || this.dirs.has(path);
  }

  /** Folders aren't stored: an empty one is gone after a reload, as nothing needs it then. */
  async createDir(path: string): Promise<void> {
    if (this.files.has(path)) throw new Error(`Is a file: ${path}`);
    this.addDirs(path);
  }

  /** Recursive, like the desktop watcher: changes to `path` and anything under it. */
  watch(path: string, onChange: (event: ChangeEvent) => void): Unsubscribe {
    const watcher = { path, onChange };
    this.watchers.add(watcher);
    return () => this.watchers.delete(watcher);
  }

  async canWrite(): Promise<boolean> {
    return true;
  }

  private put(path: string, content: string) {
    this.files.set(path, content);
    this.addDirs(parentOf(path));
  }

  private addDirs(path: string) {
    for (let dir = path; dir !== "" && !this.dirs.has(dir); dir = parentOf(dir)) {
      this.dirs.add(dir);
    }
    this.dirs.add("/");
  }

  private stored(): Record<string, string | null> {
    const json = this.storage?.getItem(DEMO_STORAGE_KEY);
    if (!json) return {};
    try {
      const data: unknown = JSON.parse(json);
      if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
      return Object.fromEntries(
        Object.entries(data).filter(
          (entry): entry is [string, string | null] =>
            typeof entry[1] === "string" || entry[1] === null,
        ),
      );
    } catch {
      // A broken store starts the demo over from the samples.
      return {};
    }
  }

  private persist(changes: Record<string, string | null>) {
    this.storage?.setItem(DEMO_STORAGE_KEY, JSON.stringify({ ...this.stored(), ...changes }));
  }

  private emit(event: ChangeEvent) {
    for (const watcher of this.watchers) {
      if (event.path === watcher.path || event.path.startsWith(joinPath(watcher.path, ""))) {
        setTimeout(() => {
          if (this.watchers.has(watcher)) watcher.onChange(event);
        });
      }
    }
  }
}

/** "/demo/a.md" -> "/demo"; "/demo" -> "/"; "/" -> "". */
function parentOf(path: string): string {
  if (path === "/") return "";
  const slash = path.lastIndexOf("/");
  return slash <= 0 ? "/" : path.slice(0, slash);
}
