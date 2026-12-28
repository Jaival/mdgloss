import { useEffect, useRef, useState } from "react";
import { serializeAnnotations } from "./format";
import type { AnnotationStore, StorageLocation } from "./store";
import type { AnnotationFile, Highlight } from "./types";

interface Loaded {
  path: string;
  /** null when the stored file couldn't be read; it is then never written. */
  file: AnnotationFile | null;
  error: string | null;
  /** The last save failed, so `file` has a change that is only on screen. */
  unsaved: boolean;
  /** Where the last save went; null before the first save. */
  location: StorageLocation | null;
}

export interface Annotations {
  /** Empty while loading, and when the stored file couldn't be read. */
  highlights: Highlight[];
  /** False until loaded, and when saving would overwrite a file that couldn't be read. */
  editable: boolean;
  error: string | null;
  /** Where the last save went; null before the first save. */
  location: StorageLocation | null;
  /** Applies a change to the highlights and saves the file. */
  update: (change: (highlights: Highlight[]) => Highlight[]) => void;
}

/**
 * The annotations of the markdown file at `path`. Saves are queued, so they
 * reach the disk in the order they were made.
 */
export function useAnnotations(store: AnnotationStore | null, path: string | null): Annotations {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // The latest state, for updates made before React re-renders.
  const latest = useRef<Loaded | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (!store || !path) return;
    let cancelled = false;
    const show = (next: Loaded) => {
      if (cancelled) return;
      latest.current = next;
      setLoaded(next);
    };
    store.load(path).then(
      (file) => show({ path, file, error: null, unsaved: false, location: null }),
      (e: unknown) =>
        show({
          path,
          file: null,
          error: `Highlights not loaded: ${message(e)}`,
          unsaved: false,
          location: null,
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [store, path]);

  // A result for another file (or none yet) means this file is still loading.
  const current = loaded && loaded.path === path ? loaded : null;

  // Load again when the stored file changes on disk: another device synced it,
  // a `git pull` updated it, or another window saved it. Watching starts again
  // after the first save, which may have created the .mdgloss folder.
  const savedTo = current?.location ?? null;
  useEffect(() => {
    if (!store || !path) return;
    return store.watch(path, () => {
      // Queued behind saves, so this app's own writes have landed first.
      saving.current = saving.current
        .then(async () => {
          const state = latest.current;
          // A failed save's change is only on screen; don't replace it.
          if (state?.path !== path || state.unsaved) return;
          const file = await store.load(path);
          // An edit made meanwhile merges the copy on disk when it saves.
          if (latest.current !== state) return;
          // After a reload that failed, the same file still has to clear its error.
          if (
            !state.error &&
            state.file &&
            serializeAnnotations(file) === serializeAnnotations(state.file)
          ) {
            return;
          }
          latest.current = { ...state, file, error: null };
          setLoaded(latest.current);
        })
        .catch((e: unknown) => {
          if (latest.current?.path !== path) return;
          latest.current = { ...latest.current, error: `Highlights not reloaded: ${message(e)}` };
          setLoaded(latest.current);
        });
    });
  }, [store, path, savedTo]);

  function update(change: (highlights: Highlight[]) => Highlight[]) {
    const state = latest.current;
    if (!store || !state || state.path !== path || !state.file) return;
    const base = state.file;
    const file = { ...base, highlights: change(base.highlights) };
    const next = { ...state, file, error: null, unsaved: false };
    latest.current = next;
    setLoaded(next);
    saving.current = saving.current
      .then(() => store.save(state.path, file, base))
      .then(({ location, file: saved }) => {
        if (latest.current?.path !== state.path) return;
        // Show changes merged in from disk, unless a newer edit is waiting to
        // save; that save merges them again.
        const shown = latest.current.file === file ? saved : latest.current.file;
        latest.current = { ...latest.current, file: shown, location };
        setLoaded(latest.current);
      })
      .catch((e: unknown) => {
        // The change stays on screen; the error says it isn't on disk.
        if (latest.current?.path !== state.path) return;
        latest.current = {
          ...latest.current,
          error: `Highlights not saved: ${message(e)}`,
          unsaved: true,
        };
        setLoaded(latest.current);
      });
  }

  return {
    highlights: current?.file?.highlights ?? [],
    editable: Boolean(current?.file),
    error: current?.error ?? null,
    location: current?.location ?? null,
    update,
  };
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
