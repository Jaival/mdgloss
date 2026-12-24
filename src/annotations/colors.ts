import type { HighlightColor } from "./types";

export const COLOR_NAMES: Record<HighlightColor, string> = {
  yellow: "Yellow",
  green: "Green",
  pink: "Pink",
  purple: "Purple",
};

/** Tailwind classes that fill a swatch or highlight wash with a highlight's colour. */
export const HIGHLIGHT_FILL: Record<HighlightColor, string> = {
  yellow: "bg-highlight-yellow",
  green: "bg-highlight-green",
  pink: "bg-highlight-pink",
  purple: "bg-highlight-purple",
};

/** Opaque ink fills for margin dots, leader lines, spine ticks, and filter pills. */
export const HIGHLIGHT_SOLID: Record<HighlightColor, string> = {
  yellow: "bg-highlight-yellow-solid",
  green: "bg-highlight-green-solid",
  pink: "bg-highlight-pink-solid",
  purple: "bg-highlight-purple-solid",
};

/** Tailwind classes for a left border in a highlight's colour (card quotes, margin cards). */
export const HIGHLIGHT_BORDER: Record<HighlightColor, string> = {
  yellow: "border-l-highlight-yellow-solid",
  green: "border-l-highlight-green-solid",
  pink: "border-l-highlight-pink-solid",
  purple: "border-l-highlight-purple-solid",
};
