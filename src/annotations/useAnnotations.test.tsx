// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { DemoFileSystem } from "../fs/demo";
import { emptyAnnotations, parseAnnotations, serializeAnnotations } from "./format";
import { sidecarPath } from "./sidecar";
import { SidecarStore, type AnnotationStore, type Saved } from "./store";
import type { AnnotationFile, Highlight } from "./types";
import { useAnnotations, type Annotations } from "./useAnnotations";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const DOC = "/notes/week1.md";
const OTHER = "/notes/week2.md";

function highlight(id: string, fields: Partial<Highlight> = {}): Highlight {
  return {
    id,
    quote: id,
    prefix: "",
    suffix: "",
    offset: 0,
    color: "yellow",
    comment: null,
    status: "anchored",
    created: "2026-12-01T09:00:00.000Z",
    updated: "2026-12-01T09:00:00.000Z",
    ...fields,
  };
}

function fileWith(...highlights: Highlight[]): AnnotationFile {
  return { ...emptyAnnotations("week1.md"), highlights };
}

const ids = (highlights: Highlight[]) => highlights.map((h) => h.id);
const add = (h: Highlight) => (highlights: Highlight[]) => [...highlights, h];

/** Lets promises, React updates and the demo watcher's timers run. */
async function settle() {
  for (let i = 0; i < 10; i++) {
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  }
}

const mounted: (() => void)[] = [];
afterEach(() => mounted.splice(0).forEach((unmount) => unmount()));

/** Renders useAnnotations; `result.current` is its latest return value. */
function render(store: AnnotationStore, path: string) {
  const result = {} as { current: Annotations };
  function Probe({ path }: { path: string }) {
    result.current = useAnnotations(store, path);
    return null;
  }
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<Probe path={path} />));
  mounted.push(() => act(() => root.unmount()));
  return {
    result,
    show: (next: string) => act(() => root.render(<Probe path={next} />)),
  };
}

/** A store whose saves (and, if asked, loads) wait until the test resolves them. */
function controlledStore(files: Record<string, AnnotationFile> = {}) {
  const saves: {
    path: string;
    annotations: AnnotationFile;
    base: AnnotationFile;
    resolve: (saved: Saved) => void;
    reject: (error: Error) => void;
  }[] = [];
  const loads: { path: string; resolve: (file: AnnotationFile) => void }[] = [];
  const watchers = new Set<() => void>();
  let holdLoads = false;
  const store: AnnotationStore = {
    load: (path) =>
      holdLoads
        ? new Promise((resolve) => loads.push({ path, resolve }))
        : Promise.resolve(files[path] ?? emptyAnnotations("week1.md")),
    save: (path, annotations, base) =>
      new Promise((resolve, reject) => saves.push({ path, annotations, base, resolve, reject })),
    watch: (_path, onChange) => {
      watchers.add(onChange);
      return () => watchers.delete(onChange);
    },
  };
  return {
    store,
    saves,
    loads,
    holdLoads: () => (holdLoads = true),
    /** Tells the hook the stored file changed on disk. */
    changeOnDisk: () => act(() => watchers.forEach((onChange) => onChange())),
  };
}

/** The real sidecar store on an in-memory file system, as the web demo uses it. */
function sidecarStore(sidecar?: AnnotationFile) {
  const fs = new DemoFileSystem({
    [DOC]: "# Week 1",
    [OTHER]: "# Week 2",
    ...(sidecar && { [sidecarPath(DOC)]: serializeAnnotations(sidecar) }),
  });
  const onDisk = async () => parseAnnotations(await fs.readFile(sidecarPath(DOC)));
  /** Writes the sidecar the way another device or `git pull` would. */
  const writeElsewhere = (file: AnnotationFile) =>
    act(() => fs.writeFile(sidecarPath(DOC), serializeAnnotations(file)));
  return { fs, store: new SidecarStore(fs), onDisk, writeElsewhere };
}

describe("useAnnotations", () => {
  it("is not editable until the file's annotations are loaded", async () => {
    const { store } = sidecarStore(fileWith(highlight("a")));
    const { result } = render(store, DOC);
    expect(result.current.editable).toBe(false);
    expect(result.current.highlights).toEqual([]);
    await settle();
    expect(result.current.editable).toBe(true);
    expect(ids(result.current.highlights)).toEqual(["a"]);
    expect(result.current.location).toBeNull();
  });

  describe("save queue", () => {
    it("shows a change at once and saves it with the file it was made from", async () => {
      const { store, saves } = controlledStore({ [DOC]: fileWith(highlight("a")) });
      const { result } = render(store, DOC);
      await settle();

      act(() => result.current.update(add(highlight("b"))));
      expect(ids(result.current.highlights)).toEqual(["a", "b"]);
      await settle();
      expect(saves).toHaveLength(1);
      expect(ids(saves[0].base.highlights)).toEqual(["a"]);
      expect(ids(saves[0].annotations.highlights)).toEqual(["a", "b"]);
    });

    it("starts a save only after the one before it finished, in order", async () => {
      const { store, saves } = controlledStore();
      const { result } = render(store, DOC);
      await settle();

      act(() => result.current.update(add(highlight("a"))));
      act(() => result.current.update(add(highlight("b"))));
      await settle();
      expect(saves).toHaveLength(1);

      await act(async () => saves[0].resolve({ location: "sidecar", file: saves[0].annotations }));
      await settle();
      expect(saves).toHaveLength(2);
      // The second change was made on top of the first, before it reached the disk.
      expect(ids(saves[1].base.highlights)).toEqual(["a"]);
      expect(ids(saves[1].annotations.highlights)).toEqual(["a", "b"]);
    });

    it("shows what the save merged in from disk", async () => {
      const { store, saves } = controlledStore();
      const { result } = render(store, DOC);
      await settle();

      act(() => result.current.update(add(highlight("mine"))));
      await settle();
      const merged = fileWith(highlight("mine"), highlight("theirs"));
      await act(async () => saves[0].resolve({ location: "sidecar", file: merged }));
      await settle();
      expect(ids(result.current.highlights)).toEqual(["mine", "theirs"]);
      expect(result.current.location).toBe("sidecar");
    });

    it("keeps a newer edit on screen when an older save returns a merge", async () => {
      const { store, saves } = controlledStore();
      const { result } = render(store, DOC);
      await settle();

      act(() => result.current.update(add(highlight("first"))));
      act(() => result.current.update(add(highlight("second"))));
      await settle();
      await act(async () =>
        saves[0].resolve({
          location: "sidecar",
          file: fileWith(highlight("first"), highlight("theirs")),
        }),
      );
      await settle();
      // The merge result would drop "second"; the queued save merges "theirs" again.
      expect(ids(result.current.highlights)).toEqual(["first", "second"]);

      await act(async () =>
        saves[1].resolve({
          location: "sidecar",
          file: fileWith(highlight("first"), highlight("second"), highlight("theirs")),
        }),
      );
      await settle();
      expect(ids(result.current.highlights)).toEqual(["first", "second", "theirs"]);
    });

    it("keeps a failed save's change on screen and says it isn't saved", async () => {
      const { store, saves } = controlledStore();
      const { result } = render(store, DOC);
      await settle();

      act(() => result.current.update(add(highlight("a"))));
      await settle();
      await act(async () => saves[0].reject(new Error("disk full")));
      await settle();
      expect(ids(result.current.highlights)).toEqual(["a"]);
      expect(result.current.error).toBe("Highlights not saved: disk full");

      // A failed save doesn't block the queue; the next change saves both.
      act(() => result.current.update(add(highlight("b"))));
      expect(result.current.error).toBeNull();
      await settle();
      expect(saves).toHaveLength(2);
      expect(ids(saves[1].annotations.highlights)).toEqual(["a", "b"]);
    });

    it("doesn't show a save's result on another file opened meanwhile", async () => {
      const { store, saves } = controlledStore({ [OTHER]: fileWith(highlight("other")) });
      const { result, show } = render(store, DOC);
      await settle();

      act(() => result.current.update(add(highlight("a"))));
      show(OTHER);
      await settle();
      expect(ids(result.current.highlights)).toEqual(["other"]);
      await act(async () => saves[0].resolve({ location: "sidecar", file: saves[0].annotations }));
      await settle();
      expect(ids(result.current.highlights)).toEqual(["other"]);
      expect(saves[0].path).toBe(DOC);
    });

    it("shows nothing for the previous file while the next one loads", async () => {
      const control = controlledStore({ [DOC]: fileWith(highlight("a")) });
      const { result, show } = render(control.store, DOC);
      await settle();
      control.holdLoads();

      show(OTHER);
      expect(result.current.highlights).toEqual([]);
      expect(result.current.editable).toBe(false);
      act(() => result.current.update(add(highlight("lost"))));
      await settle();
      expect(control.saves).toHaveLength(0);

      await act(async () => control.loads[0].resolve(fileWith(highlight("other"))));
      await settle();
      expect(ids(result.current.highlights)).toEqual(["other"]);
    });
  });

  describe("on the sidecar store", () => {
    it("merges a change made on disk between two queued saves", async () => {
      const { store, onDisk, writeElsewhere } = sidecarStore(fileWith(highlight("a")));
      const { result } = render(store, DOC);
      await settle();

      act(() => result.current.update(add(highlight("mine"))));
      await writeElsewhere(fileWith(highlight("a"), highlight("theirs")));
      act(() => result.current.update(add(highlight("mine2"))));
      await settle();

      const expected = ["a", "mine", "mine2", "theirs"];
      expect(ids((await onDisk()).highlights).sort()).toEqual(expected);
      expect(ids(result.current.highlights).sort()).toEqual(expected);
    });

    it("keeps a deletion made on disk when this window saves", async () => {
      const { store, onDisk, writeElsewhere } = sidecarStore(
        fileWith(highlight("a"), highlight("b")),
      );
      const { result } = render(store, DOC);
      await settle();

      await writeElsewhere(fileWith(highlight("a")));
      act(() => result.current.update(add(highlight("c"))));
      await settle();
      expect(ids((await onDisk()).highlights)).toEqual(["a", "c"]);
      expect(ids(result.current.highlights)).toEqual(["a", "c"]);
    });

    it("never writes over a sidecar it couldn't read", async () => {
      const { fs, store } = sidecarStore();
      await fs.createDir("/notes/.mdgloss");
      await fs.writeFile(sidecarPath(DOC), "{ not json");
      const { result } = render(store, DOC);
      await settle();

      expect(result.current.editable).toBe(false);
      expect(result.current.error).toMatch(/^Highlights not loaded: /);
      act(() => result.current.update(add(highlight("a"))));
      await settle();
      expect(await fs.readFile(sidecarPath(DOC))).toBe("{ not json");
    });
  });

  describe("watching the sidecar", () => {
    it("loads the sidecar again when it changes on disk", async () => {
      const { store, writeElsewhere } = sidecarStore(fileWith(highlight("a")));
      const { result } = render(store, DOC);
      await settle();

      await writeElsewhere(fileWith(highlight("a"), highlight("synced")));
      await settle();
      expect(ids(result.current.highlights)).toEqual(["a", "synced"]);
    });

    it("starts watching after the first save creates the .mdgloss folder", async () => {
      const { fs, store, writeElsewhere } = sidecarStore();
      const { result } = render(store, DOC);
      await settle();
      expect(await fs.exists("/notes/.mdgloss")).toBe(false);

      act(() => result.current.update(add(highlight("a"))));
      await settle();
      expect(result.current.location).toBe("sidecar");

      await writeElsewhere(fileWith(highlight("a"), highlight("synced")));
      await settle();
      expect(ids(result.current.highlights)).toEqual(["a", "synced"]);
    });

    it("doesn't let its own saves undo an edit made while they land", async () => {
      const { store, onDisk } = sidecarStore(fileWith());
      const { result } = render(store, DOC);
      await settle();

      for (const id of ["a", "b", "c"]) {
        act(() => result.current.update(add(highlight(id))));
        await act(() => Promise.resolve());
      }
      await settle();
      expect(ids(result.current.highlights)).toEqual(["a", "b", "c"]);
      expect(ids((await onDisk()).highlights)).toEqual(["a", "b", "c"]);
    });

    it("doesn't replace a change whose save failed", async () => {
      const { fs, store, writeElsewhere } = sidecarStore(fileWith(highlight("a")));
      const { result } = render(store, DOC);
      await settle();

      const rename = fs.rename.bind(fs);
      fs.rename = () => Promise.reject(new Error("locked"));
      act(() => result.current.update(add(highlight("unsaved"))));
      await settle();
      expect(result.current.error).toBe("Highlights not saved: locked");

      fs.rename = rename;
      await writeElsewhere(fileWith(highlight("a"), highlight("synced")));
      await settle();
      expect(ids(result.current.highlights)).toEqual(["a", "unsaved"]);
      expect(result.current.error).toBe("Highlights not saved: locked");
    });

    it("doesn't let a reload replace an edit made while it was loading", async () => {
      const control = controlledStore({ [DOC]: fileWith(highlight("a")) });
      const { result } = render(control.store, DOC);
      await settle();
      control.holdLoads();

      control.changeOnDisk();
      await settle();
      expect(control.loads).toHaveLength(1);
      act(() => result.current.update(add(highlight("mine"))));
      await act(async () =>
        control.loads[0].resolve(fileWith(highlight("a"), highlight("theirs"))),
      );
      await settle();
      // The edit's save merges "theirs" in; until then the edit stays on screen.
      expect(ids(result.current.highlights)).toEqual(["a", "mine"]);

      const save = control.saves[0];
      expect(ids(save.annotations.highlights)).toEqual(["a", "mine"]);
      await act(async () =>
        save.resolve({
          location: "sidecar",
          file: fileWith(highlight("a"), highlight("mine"), highlight("theirs")),
        }),
      );
      await settle();
      expect(ids(result.current.highlights)).toEqual(["a", "mine", "theirs"]);
    });

    it("says so when the changed sidecar can't be read", async () => {
      const { fs, store } = sidecarStore(fileWith(highlight("a")));
      const { result } = render(store, DOC);
      await settle();

      await act(() => fs.writeFile(sidecarPath(DOC), "{ half written"));
      await settle();
      expect(result.current.error).toMatch(/^Highlights not reloaded: /);
      expect(ids(result.current.highlights)).toEqual(["a"]);
    });

    it("loads the sidecar again once it can be read", async () => {
      const { fs, store, writeElsewhere } = sidecarStore(fileWith(highlight("a")));
      const { result } = render(store, DOC);
      await settle();
      const breakSidecar = () => act(() => fs.writeFile(sidecarPath(DOC), "{ half written"));

      // Back to the file that is on screen: only the error goes.
      await breakSidecar();
      await settle();
      await writeElsewhere(fileWith(highlight("a")));
      await settle();
      expect(result.current.error).toBeNull();
      expect(ids(result.current.highlights)).toEqual(["a"]);

      await breakSidecar();
      await settle();
      await writeElsewhere(fileWith(highlight("a"), highlight("synced")));
      await settle();
      expect(result.current.error).toBeNull();
      expect(ids(result.current.highlights)).toEqual(["a", "synced"]);
    });
  });
});
