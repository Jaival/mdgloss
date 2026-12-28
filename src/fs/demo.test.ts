import { describe, expect, it, vi } from "vitest";
import { DEMO_STORAGE_KEY, DemoFileSystem, type DemoStorage } from "./demo";
import type { ChangeEvent } from "./types";

function memoryStorage(): DemoStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

const samples = {
  "/demo/a.md": "# A",
  "/demo/notes/b.md": "# B",
  "/demo/.mdgloss/a.md.json": "{}",
};

describe("DemoFileSystem", () => {
  it("reads the sample files", async () => {
    const fs = new DemoFileSystem(samples);
    expect(await fs.readFile("/demo/a.md")).toBe("# A");
    await expect(fs.readFile("/demo/missing.md")).rejects.toThrow("No such file");
  });

  it("lists files and the folders implied by them", async () => {
    const fs = new DemoFileSystem(samples);
    const entries = await fs.listDir("/demo");
    expect(entries).toEqual(
      expect.arrayContaining([
        { path: "/demo/a.md", name: "a.md", kind: "file" },
        { path: "/demo/notes", name: "notes", kind: "directory" },
        { path: "/demo/.mdgloss", name: ".mdgloss", kind: "directory" },
      ]),
    );
    expect(entries).toHaveLength(3);
    expect(await fs.listDir("/")).toEqual([{ path: "/demo", name: "demo", kind: "directory" }]);
    await expect(fs.listDir("/demo/a.md")).rejects.toThrow("No such folder");
  });

  it("knows which files and folders exist", async () => {
    const fs = new DemoFileSystem(samples);
    expect(await fs.exists("/demo/notes")).toBe(true);
    expect(await fs.exists("/demo/notes/b.md")).toBe(true);
    expect(await fs.exists("/demo/c.md")).toBe(false);
  });

  it("writes only into folders that exist", async () => {
    const fs = new DemoFileSystem(samples);
    await expect(fs.writeFile("/demo/new/c.md", "x")).rejects.toThrow("No such folder");
    await fs.createDir("/demo/new/deeper");
    await fs.writeFile("/demo/new/deeper/c.md", "x");
    expect(await fs.readFile("/demo/new/deeper/c.md")).toBe("x");
    await expect(fs.createDir("/demo/a.md")).rejects.toThrow("Is a file");
  });

  it("renames over an existing file", async () => {
    const fs = new DemoFileSystem(samples);
    await fs.writeFile("/demo/a.md.tmp", "# A2");
    await fs.rename("/demo/a.md.tmp", "/demo/a.md");
    expect(await fs.readFile("/demo/a.md")).toBe("# A2");
    expect(await fs.exists("/demo/a.md.tmp")).toBe(false);
  });

  it("keeps writes and removals across a reload", async () => {
    const storage = memoryStorage();
    const fs = new DemoFileSystem(samples, storage);
    await fs.writeFile("/demo/a.md.tmp", "saved");
    await fs.rename("/demo/a.md.tmp", "/demo/notes/b.md");
    await fs.rename("/demo/a.md", "/demo/moved.md");

    const reloaded = new DemoFileSystem(samples, storage);
    expect(await reloaded.readFile("/demo/notes/b.md")).toBe("saved");
    expect(await reloaded.readFile("/demo/moved.md")).toBe("# A");
    expect(await reloaded.exists("/demo/a.md")).toBe(false);
    expect(await reloaded.exists("/demo/a.md.tmp")).toBe(false);
  });

  it("starts from the samples when the stored files are broken", async () => {
    const storage = memoryStorage();
    storage.setItem(DEMO_STORAGE_KEY, "not json");
    const fs = new DemoFileSystem(samples, storage);
    expect(await fs.readFile("/demo/a.md")).toBe("# A");
  });

  it("tells watchers of changes under the watched path, after the change", async () => {
    vi.useFakeTimers();
    try {
      const fs = new DemoFileSystem(samples);
      const folder: ChangeEvent[] = [];
      const other: ChangeEvent[] = [];
      fs.watch("/demo/.mdgloss", (event) => folder.push(event));
      fs.watch("/demo/notes", (event) => other.push(event));

      await fs.writeFile("/demo/.mdgloss/a.md.json.tmp", "{}");
      await fs.rename("/demo/.mdgloss/a.md.json.tmp", "/demo/.mdgloss/a.md.json");
      expect(folder).toEqual([]);
      await vi.runAllTimersAsync();

      expect(folder).toEqual([
        { path: "/demo/.mdgloss/a.md.json.tmp", kind: "created" },
        { path: "/demo/.mdgloss/a.md.json.tmp", kind: "removed" },
        { path: "/demo/.mdgloss/a.md.json", kind: "modified" },
      ]);
      expect(other).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops telling a watcher once it unsubscribes", async () => {
    vi.useFakeTimers();
    try {
      const fs = new DemoFileSystem(samples);
      const onChange = vi.fn();
      const stop = fs.watch("/demo", onChange);
      await fs.writeFile("/demo/c.md", "x");
      stop();
      await vi.runAllTimersAsync();
      expect(onChange).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
