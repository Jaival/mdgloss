import { useEffect, useLayoutEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

export type ThemeSetting = "system" | "light" | "dark" | "sepia";
export type Theme = Exclude<ThemeSetting, "system">;

export type AccentSetting = "cobalt" | "signal" | "mono";
export type LayoutMode = "rail" | "classic";
export type TextSize = "small" | "medium" | "large";

const THEME_STORAGE_KEY = "mdgloss.theme";
const ACCENT_STORAGE_KEY = "mdgloss.accent";
const LAYOUT_STORAGE_KEY = "mdgloss.layout";
const TEXT_SIZE_STORAGE_KEY = "mdgloss.textSize";

const THEME_ORDER: ThemeSetting[] = ["system", "light", "dark", "sepia"];
const ACCENT_ORDER: AccentSetting[] = ["cobalt", "signal", "mono"];
const LAYOUT_ORDER: LayoutMode[] = ["rail", "classic"];
const TEXT_SIZE_ORDER: TextSize[] = ["small", "medium", "large"];
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function isThemeSetting(value: string): value is ThemeSetting {
  return (THEME_ORDER as string[]).includes(value);
}

export function isAccentSetting(value: string): value is AccentSetting {
  return (ACCENT_ORDER as string[]).includes(value);
}

export function isLayoutMode(value: string): value is LayoutMode {
  return (LAYOUT_ORDER as string[]).includes(value);
}

export function isTextSize(value: string): value is TextSize {
  return (TEXT_SIZE_ORDER as string[]).includes(value);
}

/** The theme a setting shows. Only "system" depends on the OS. */
export function resolveTheme(setting: ThemeSetting, systemDark: boolean): Theme {
  return setting === "system" ? (systemDark ? "dark" : "light") : setting;
}

/** Sepia is a light theme: native controls and scrollbars stay light. */
export function colorScheme(theme: Theme): "light" | "dark" {
  return theme === "dark" ? "dark" : "light";
}

/** A stored theme setting, or "system" when nothing (or something unknown) is stored. */
export function parseSetting(stored: string | null): ThemeSetting {
  return stored !== null && isThemeSetting(stored) ? stored : "system";
}

/** A stored accent setting, or "cobalt" when nothing (or something unknown) is stored. */
export function parseAccent(stored: string | null): AccentSetting {
  return stored !== null && isAccentSetting(stored) ? stored : "cobalt";
}

/** A stored layout mode, or "rail" (new Gloss Rail layout) when nothing or unknown is stored. */
export function parseLayout(stored: string | null): LayoutMode {
  return stored !== null && isLayoutMode(stored) ? stored : "rail";
}

/** A stored text size, or "medium" when nothing (or something unknown) is stored. */
export function parseTextSize(stored: string | null): TextSize {
  return stored !== null && isTextSize(stored) ? stored : "medium";
}

/**
 * Light, dark, sepia or follow the OS. Uses .dark for Dark and [data-theme="sepia"] for
 * Sepia (avoiding Tailwind v4's .sepia filter collision), syncs the Tauri native title bar,
 * and remembers the choice between sessions.
 */
export function useTheme() {
  const [setting, setSetting] = useState(() =>
    parseSetting(localStorage.getItem(THEME_STORAGE_KEY)),
  );
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(DARK_QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const resolved = resolveTheme(setting, systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    // Ensure legacy .sepia class is never left on <html> (collides with Tailwind's sepia filter).
    root.classList.remove("sepia");
    if (resolved === "sepia") {
      root.dataset.theme = "sepia";
    } else {
      delete root.dataset.theme;
    }
    const scheme = colorScheme(resolved);
    root.style.colorScheme = scheme;
    localStorage.setItem(THEME_STORAGE_KEY, setting);

    if (isTauri()) {
      getCurrentWindow()
        // null follows the OS; a fixed theme would also pin prefers-color-scheme in the webview.
        .setTheme(setting === "system" ? null : scheme)
        .catch(() => {});
    }
  }, [resolved, setting]);

  return { setting, resolved, setSetting };
}

/** Persisted accent color (Cobalt, Signal Orange, or Mono Ink) via [data-accent] on <html>. */
export function useAccent() {
  const [accent, setAccent] = useState(() => parseAccent(localStorage.getItem(ACCENT_STORAGE_KEY)));

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
    localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  }, [accent]);

  return { accent, setAccent };
}

/** Persisted layout mode (new Gloss Rail vs Classic), toggled in Settings. */
export function useLayout() {
  const [layout, setLayout] = useState(() => parseLayout(localStorage.getItem(LAYOUT_STORAGE_KEY)));

  useEffect(() => {
    document.documentElement.dataset.layout = layout;
    localStorage.setItem(LAYOUT_STORAGE_KEY, layout);
  }, [layout]);

  return { layout, setLayout };
}

/** Persisted size of the document's text: [data-text-size] on <html> sets --reader-size. */
export function useTextSize() {
  const [textSize, setTextSize] = useState(() =>
    parseTextSize(localStorage.getItem(TEXT_SIZE_STORAGE_KEY)),
  );

  // Before the paint, so App can bring the reading place back in the same frame.
  useLayoutEffect(() => {
    document.documentElement.dataset.textSize = textSize;
    localStorage.setItem(TEXT_SIZE_STORAGE_KEY, textSize);
  }, [textSize]);

  return { textSize, setTextSize };
}
