import { describe, expect, it } from "vitest";
import type { ChangeEvent, FileSystem } from "../fs/types";
import { emptyAnnotations } from "./format";
import { createHighlight } from "./highlights";
import { AppDataStore, LocalAnnotationStore, SidecarStore } from "./store";

/** In-memory FileSystem that records folders and files. */
function memoryFileSystem() {
  const files = new Map<string, string>();
  const dirs = new Set<string>();
  const fs: FileSystem = {
    readFile: async (path) => {
      const content = files.get(path);
      if (content === undefined) throw new Error(`No such file: ${path}`);
      return content;
    },
    writeFile: async (path, content) => {
      files.set(path, content);
    },
    rename: async (from, to) => {
      const content = files.get(from);
      if (content === undefined) throw new Error(`No such file: ${from}`);
      files.set(to, content);
      files.delete(from);
    },
    exists: async (path) => files.has(path) || dirs.has(path),
    createDir: async (path) => {
      dirs.add(path);
    },
    listDir: async () => [],
    watch: (path, onChange) => {
      const watcher = { path, onChange };
      watchers.add(watcher);
      return () => watchers.delete(watcher);
    },
    canWrite: async () => true,
  };
  const watchers = new Set<{ path: string; onChange: (event: ChangeEvent) => void }>();
  /** Tells the watchers on `path` or a folder above it about a change. */
  const emit = (event: ChangeEvent) =>
    [...watchers]
      .filter((w) => event.path === w.path || /^[\\/]/.test(event.path.slice(w.path.length)))
      .filter((w) => event.path.startsWith(w.path))
      .forEach((w) => w.onChange(event));
  return { fs, files, dirs, watchers, emit };
}

/** Lets the store's async watch set-up finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const selection = { start: 2, end: 9, quote: "process", prefix: "A ", suffix: " is" };

describe("SidecarStore", () => {
  it("loads an empty file when there is no sidecar yet", async () => {
    const { fs } = memoryFileSystem();
    const store = new SidecarStore(fs);
    expect(await store.load("/notes/week1.md")).toEqual(emptyAnnotations("week1.md"));
  });

  it("writes .mdgloss next to the file and reads it back", async () => {
    const { fs, files, dirs } = memoryFileSystem();
    const store = new SidecarStore(fs);
    const file = {
      ...emptyAnnotations("week1.md"),
      highlights: [createHighlight(selection, "yellow")],
    };
    await store.save("/notes/week1.md", file, emptyAnnotations("week1.md"));

    expect(dirs).toContain("/notes/.mdgloss");
    expect([...files.keys()]).toEqual(["/notes/.mdgloss/week1.md.json"]);
    expect(await store.load("/notes/week1.md")).toEqual(file);
  });

  it("keeps Windows separators", async () => {
    const { fs, files, dirs } = memoryFileSystem();
    await new SidecarStore(fs).save(
      "C:\\notes\\week1.md",
      emptyAnnotations("week1.md"),
      emptyAnnotations("week1.md"),
    );
    expect(dirs).toContain("C:\\notes\\.mdgloss");
    expect([...files.keys()]).toEqual(["C:\\notes\\.mdgloss\\week1.md.json"]);
  });

  it("asks for access before reading and writing", async () => {
    const { fs } = memoryFileSystem();
    const allowed: string[] = [];
    const store = new SidecarStore(fs, async (path) => {
      allowed.push(path);
    });
    await store.load("/notes/a.md");
    await store.save("/notes/a.md", emptyAnnotations("a.md"), emptyAnnotations("a.md"));
    expect(allowed).toEqual(["/notes/a.md", "/notes/a.md"]);
  });

  it("fails to load a broken sidecar rather than starting over", async () => {
    const { fs, files } = memoryFileSystem();
    files.set("/notes/.mdgloss/a.md.json", "{ broken");
    await expect(new SidecarStore(fs).load("/notes/a.md")).rejects.toThrow(/not valid JSON/);
  });

  it("merges a change made on disk since the file was read", async () => {
    const { fs } = memoryFileSystem();
    const store = new SidecarStore(fs);
    const base = await store.load("/notes/a.md");
    const theirs = createHighlight(selection, "green");
    await new SidecarStore(fs).save("/notes/a.md", { ...base, highlights: [theirs] }, base);

    const ours = createHighlight(selection, "yellow");
    const saved = await store.save("/notes/a.md", { ...base, highlights: [ours] }, base);

    const ids = [ours.id, theirs.id];
    expect(saved.file.highlights.map((h) => h.id)).toEqual(ids);
    expect((await store.load("/notes/a.md")).highlights.map((h) => h.id)).toEqual(ids);
  });

  it("keeps the highlights when the sidecar was removed elsewhere", async () => {
    const { fs, files } = memoryFileSystem();
    const store = new SidecarStore(fs);
    const file = { ...emptyAnnotations("a.md"), highlights: [createHighlight(selection, "pink")] };
    await store.save("/notes/a.md", file, emptyAnnotations("a.md"));
    files.delete("/notes/.mdgloss/a.md.json");

    const edited = {
      ...file,
      highlights: [...file.highlights, createHighlight(selection, "green")],
    };
    expect((await store.save("/notes/a.md", edited, file)).file).toEqual(edited);
  });

  it("writes a temporary file and renames it over the sidecar", async () => {
    const { fs, files } = memoryFileSystem();
    const written: string[] = [];
    const store = new SidecarStore({
      ...fs,
      writeFile: (path, content) => {
        written.push(path);
        return fs.writeFile(path, content);
      },
    });
    await store.save("/notes/a.md", emptyAnnotations("a.md"), emptyAnnotations("a.md"));

    expect(written).toEqual(["/notes/.mdgloss/a.md.json.tmp"]);
    expect([...files.keys()]).toEqual(["/notes/.mdgloss/a.md.json"]);
  });

  it("leaves the sidecar as it was when the rename fails", async () => {
    const { fs, files } = memoryFileSystem();
    const file = { ...emptyAnnotations("a.md"), highlights: [createHighlight(selection, "pink")] };
    await new SidecarStore(fs).save("/notes/a.md", file, emptyAnnotations("a.md"));
    const before = files.get("/notes/.mdgloss/a.md.json");

    const failing = new SidecarStore({ ...fs, rename: () => Promise.reject(new Error("crash")) });
    await expect(failing.save("/notes/a.md", emptyAnnotations("a.md"), file)).rejects.toThrow();
    expect(files.get("/notes/.mdgloss/a.md.json")).toBe(before);
  });

  it("reports changes to the sidecar only, from its .mdgloss folder", async () => {
    const { fs, dirs, watchers, emit } = memoryFileSystem();
    dirs.add("/notes/.mdgloss");
    const store = new SidecarStore(fs);
    let changes = 0;
    const stop = store.watch("/notes/week1.md", () => changes++);
    await settle();
    expect([...watchers].map((w) => w.path)).toEqual(["/notes/.mdgloss"]);

    emit({ path: "/notes/.mdgloss/week1.md.json", kind: "modified" });
    emit({ path: "/notes/.mdgloss/week1.md.json", kind: "created" });
    emit({ path: "/notes/.mdgloss/week1.md.json.tmp", kind: "created" });
    emit({ path: "/notes/.mdgloss/week2.md.json", kind: "modified" });
    // Removed elsewhere: the highlights on screen stay (see save).
    emit({ path: "/notes/.mdgloss/week1.md.json", kind: "removed" });
    expect(changes).toBe(2);

    stop();
    expect(watchers.size).toBe(0);
  });

  it("matches Windows paths whatever the separator", async () => {
    const { fs, dirs, emit } = memoryFileSystem();
    dirs.add("C:\\notes\\.mdgloss");
    const store = new SidecarStore(fs);
    let changes = 0;
    store.watch("C:\\notes\\week1.md", () => changes++);
    await settle();
    emit({ path: "C:\\notes\\.mdgloss\\week1.md.json", kind: "modified" });
    expect(changes).toBe(1);
  });

  it("doesn't watch a .mdgloss folder that doesn't exist yet", async () => {
    const { fs, watchers } = memoryFileSystem();
    new SidecarStore(fs).watch("/notes/week1.md", () => {});
    await settle();
    expect(watchers.size).toBe(0);
  });

  it("doesn't start watching after an early unsubscribe", async () => {
    const { fs, dirs, watchers } = memoryFileSystem();
    dirs.add("/notes/.mdgloss");
    new SidecarStore(fs).watch("/notes/week1.md", () => {})();
    await settle();
    expect(watchers.size).toBe(0);
  });
});

describe("AppDataStore", () => {
  const dir = async () => "/appdata/annotations";

  it("keeps one file per markdown path, named by a hash", async () => {
    const { fs, files, dirs } = memoryFileSystem();
    const store = new AppDataStore(fs, dir);
    await store.save("/a/week1.md", emptyAnnotations("week1.md"));
    await store.save("/b/week1.md", emptyAnnotations("week1.md"));

    expect(dirs).toContain("/appdata/annotations");
    const names = [...files.keys()];
    expect(names).toHaveLength(2);
    for (const name of names) expect(name).toMatch(/^\/appdata\/annotations\/[0-9a-f]{64}\.json$/);
  });

  it("records the markdown path and reads the file back", async () => {
    const { fs, files } = memoryFileSystem();
    const store = new AppDataStore(fs, dir);
    const file = {
      ...emptyAnnotations("week1.md"),
      highlights: [createHighlight(selection, "pink")],
    };
    await store.save("/a/week1.md", file);

    expect(JSON.parse([...files.values()][0]).path).toBe("/a/week1.md");
    expect(await store.load("/a/week1.md")).toMatchObject(file);
    expect(await store.load("/b/week1.md")).toEqual(emptyAnnotations("week1.md"));
  });
});

describe("LocalAnnotationStore", () => {
  const dir = async () => "/appdata/annotations";
  const none = emptyAnnotations("a.md");

  function stores(fs: FileSystem) {
    const sidecar = new SidecarStore(fs);
    const app = new AppDataStore(fs, dir);
    return { sidecar, app, local: new LocalAnnotationStore(sidecar, app) };
  }

  it("saves to the sidecar, whether a file or its folder was opened", async () => {
    const { fs, files } = memoryFileSystem();
    const { local } = stores(fs);
    const file = {
      ...emptyAnnotations("a.md"),
      highlights: [createHighlight(selection, "yellow")],
    };

    expect((await local.save("/notes/a.md", file, none)).location).toBe("sidecar");
    expect([...files.keys()]).toEqual(["/notes/.mdgloss/a.md.json"]);
  });

  it("merges highlights from app storage and moves them on the next save", async () => {
    const { fs } = memoryFileSystem();
    const { sidecar, app, local } = stores(fs);
    const inSidecar = createHighlight(selection, "yellow");
    const inApp = createHighlight(selection, "pink");
    await sidecar.save("/notes/a.md", { ...none, highlights: [inSidecar] }, none);
    await app.save("/notes/a.md", { ...none, highlights: [inApp] });

    const loaded = await local.load("/notes/a.md");
    expect(loaded.highlights.map((h) => h.id)).toEqual([inSidecar.id, inApp.id]);

    // Deleting the moved highlight must stick: app storage no longer has it.
    await local.save("/notes/a.md", { ...loaded, highlights: [inSidecar] }, loaded);
    expect((await app.load("/notes/a.md")).highlights).toEqual([]);
    expect((await local.load("/notes/a.md")).highlights.map((h) => h.id)).toEqual([inSidecar.id]);
  });

  it("moves app-storage highlights into a sidecar that doesn't have them", async () => {
    const { fs } = memoryFileSystem();
    const { sidecar, app, local } = stores(fs);
    const inSidecar = createHighlight(selection, "yellow");
    const inApp = createHighlight(selection, "pink");
    await sidecar.save("/notes/a.md", { ...none, highlights: [inSidecar] }, none);
    await app.save("/notes/a.md", { ...none, highlights: [inApp] });

    const loaded = await local.load("/notes/a.md");
    const added = createHighlight(selection, "green");
    await local.save(
      "/notes/a.md",
      { ...loaded, highlights: [...loaded.highlights, added] },
      loaded,
    );

    const ids = [inSidecar.id, inApp.id, added.id];
    expect((await sidecar.load("/notes/a.md")).highlights.map((h) => h.id)).toEqual(ids);
  });

  it("doesn't duplicate a highlight that is in both places", async () => {
    const { fs } = memoryFileSystem();
    const { sidecar, app, local } = stores(fs);
    const both = { ...emptyAnnotations("a.md"), highlights: [createHighlight(selection, "green")] };
    await sidecar.save("/notes/a.md", both, none);
    await app.save("/notes/a.md", both);
    expect((await local.load("/notes/a.md")).highlights).toHaveLength(1);
  });

  it("falls back to app storage when the sidecar can't be written", async () => {
    const { fs, files } = memoryFileSystem();
    const readOnly: FileSystem = {
      ...fs,
      createDir: async (path) => {
        if (path.includes(".mdgloss")) throw new Error("Access is denied");
        return fs.createDir(path);
      },
    };
    const { local } = stores(readOnly);
    const file = {
      ...emptyAnnotations("a.md"),
      highlights: [createHighlight(selection, "yellow")],
    };

    expect((await local.save("/locked/a.md", file, none)).location).toBe("app");
    expect([...files.keys()][0]).toMatch(/^\/appdata\/annotations\//);
    expect((await local.load("/locked/a.md")).highlights).toEqual(file.highlights);
  });

  describe("when a sidecar with highlights can't be written for a while", () => {
    const at = (day: number) => `2026-12-0${day}T09:00:00.000Z`;
    const old = { ...createHighlight(selection, "yellow"), updated: at(1) };
    const commented = { ...old, comment: "Kept", updated: at(2) };
    const added = createHighlight(selection, "pink");
    const before = { ...none, highlights: [old] };
    const after = { ...none, highlights: [commented, added] };

    /** The sidecar holds `before`; saving `after` went to app storage. */
    async function savedWhileLocked() {
      const { fs } = memoryFileSystem();
      let locked = false;
      const lockable: FileSystem = {
        ...fs,
        rename: async (from, to) => {
          if (locked) throw new Error("Access is denied");
          return fs.rename(from, to);
        },
      };
      const { sidecar, app, local } = stores(lockable);
      await local.save("/notes/a.md", before, none);
      locked = true;
      expect((await local.save("/notes/a.md", after, before)).location).toBe("app");
      return {
        sidecar,
        app,
        local,
        reopened: () => stores(lockable).local,
        unlock: () => (locked = false),
      };
    }

    it("shows the changes after a restart", async () => {
      const { reopened } = await savedWhileLocked();
      expect((await reopened().load("/notes/a.md")).highlights).toEqual([commented, added]);
    });

    it("moves them to the sidecar on the next save", async () => {
      const { sidecar, app, local, unlock } = await savedWhileLocked();
      unlock();
      const next = {
        ...after,
        highlights: [...after.highlights, createHighlight(selection, "green")],
      };
      expect((await local.save("/notes/a.md", next, after)).file.highlights).toEqual(
        next.highlights,
      );
      expect((await sidecar.load("/notes/a.md")).highlights).toEqual(next.highlights);
      expect((await app.load("/notes/a.md")).highlights).toEqual([]);
    });

    it("moves them on the first save after a restart, a deletion included", async () => {
      const { sidecar, reopened, unlock } = await savedWhileLocked();
      unlock();
      const local = reopened();
      const loaded = await local.load("/notes/a.md");
      await local.save("/notes/a.md", { ...loaded, highlights: [commented] }, loaded);
      expect((await sidecar.load("/notes/a.md")).highlights).toEqual([commented]);
      expect((await local.load("/notes/a.md")).highlights).toEqual([commented]);
    });
  });

  it("refuses to load when the sidecar is broken", async () => {
    const { fs, files } = memoryFileSystem();
    files.set("/notes/.mdgloss/a.md.json", "{ broken");
    await expect(stores(fs).local.load("/notes/a.md")).rejects.toThrow(/not valid JSON/);
  });

  it("still loads the sidecar when the app-storage copy is broken", async () => {
    const { fs, files } = memoryFileSystem();
    const { sidecar, app, local } = stores(fs);
    const file = {
      ...emptyAnnotations("a.md"),
      highlights: [createHighlight(selection, "yellow")],
    };
    await sidecar.save("/notes/a.md", file, none);
    await app.save("/notes/a.md", file);
    const appFile = [...files.keys()].find((path) => path.startsWith("/appdata"))!;
    files.set(appFile, "{ broken");

    const error = console.error;
    console.error = () => {};
    try {
      expect((await local.load("/notes/a.md")).highlights).toEqual(file.highlights);
    } finally {
      console.error = error;
    }
  });
});
