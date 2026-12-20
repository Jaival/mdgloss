/**
 * Whether a key event's target takes text, so single-key shortcuts should
 * leave the key alone: an input, a textarea, a select or editable content.
 */
export function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
}

/** Platform-appropriate primary modifier label ("Cmd" on macOS, "Ctrl" elsewhere). */
export function modKeyForPlatform(platform: string): "Cmd" | "Ctrl" {
  return /mac|iphone|ipad|ipod/i.test(platform) ? "Cmd" : "Ctrl";
}

export const MOD_KEY: "Cmd" | "Ctrl" =
  typeof navigator !== "undefined"
    ? modKeyForPlatform(navigator.platform || navigator.userAgent || "")
    : "Ctrl";

/** Ctrl+K, or Cmd+K on macOS: opens and closes the command palette. */
export function isPaletteShortcut(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === "k"
  );
}

/** Ctrl+, or Cmd+, on macOS: opens and closes Settings. */
export function isSettingsShortcut(event: KeyboardEvent): boolean {
  return (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key === ",";
}

/** Ctrl+Z or Cmd+Z on macOS (without Shift): undoes the last highlight deletion. */
export function isUndoShortcut(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === "z"
  );
}
