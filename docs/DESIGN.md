# mdgloss — Design System

> Source of truth for UI decisions in mdgloss. Read this before building or changing any screen.
> Built on shadcn/ui preset [`b1NZnpTzRS`](https://ui.shadcn.com/create?preset=b1NZnpTzRS).

## 1. Setup

```bash
bunx --bun shadcn@latest init -p b1NZnpTzRS -t vite
bunx --bun shadcn@latest add button dialog dropdown-menu tooltip sidebar scroll-area popover command separator
```

To check what the preset contains at any time:

```bash
bunx --bun shadcn@latest preset decode b1NZnpTzRS
```

Do not hand-edit preset codes or build preset URLs manually. Use the CLI.

### Preset at a glance

| Setting        | Value                                                               |
| -------------- | ------------------------------------------------------------------- |
| Style          | De-`sera` shadcn/ui (sentence case, `rounded-md`)                   |
| Base color     | Neutral cool slate (Light/Dark) + warm paper (Sepia)                |
| Accents        | Selectable: Cobalt (default), Signal Orange, Mono Ink               |
| Layout         | Selectable: Gloss Rail (default) or Classic (persisted in Settings) |
| Chart colors   | `teal`                                                              |
| Interface font | IBM Plex Sans (user setting)                                        |
| Editor font    | Obel Mono (user setting)                                            |
| Icons          | Lucide (`lucide-react`)                                             |
| Radius         | default — `0.625rem` (10px)                                         |
| Menu accent    | `subtle`                                                            |
| Menu color     | `default-translucent`                                               |

## 2. Design intent

mdgloss is a reading tool first. The UI should step back so the document leads.

- **Calm, legible, quiet.** Neutral surfaces paired with one user-chosen accent (**Cobalt**, **Signal Orange**, or **Mono Ink**), all verified ≥ 4.88:1 WCAG AA across Light, Sepia, and Dark. The accent marks the current thing: active file/section, focused control, selected filter, viewport bracket, and section numbers. Nothing else.
- **Text is the hero.** Long-form readability beats density. Chrome (rail, sidebars) is lighter in weight and contrast than the document, and always follows the active theme (Light, Sepia, or Dark).
- **Annotations are the only loud color.** Highlights carry the user's meaning, so they get translucent wash fills in prose (`--highlight-*`) and opaque ink tokens (`--highlight-*-solid`) for spine ticks, leader lines, margin dots, and filter pills.
- **Desktop-native feel.** It runs in Tauri, so it should feel like an app, not a website: no hover-only affordances, no page-level scroll on the shell, keyboard-first, title bar in the active theme.

## 3. Color tokens

All colors are CSS variables in `src/index.css`: OKLCH for surfaces, text and lines, hex for the accents and the highlight ink. **Use semantic tokens through Tailwind classes** (`bg-background`, `text-muted-foreground`, `border-border`). Never hard-code hex/oklch in components, and never write manual `dark:` color overrides. The tokens already swap in `.dark`.

### Core

The values are in `src/index.css`; change both together. `primary`, `primary-foreground` and `ring` come from the accent (below).

| Token              | Light                        | Sepia                   | Dark                         | Use for                     |
| ------------------ | ---------------------------- | ----------------------- | ---------------------------- | --------------------------- |
| `background`       | `oklch(1 0 0)`               | `oklch(0.955 0.025 85)` | `oklch(0.155 0.012 258)`     | App + reading surface       |
| `foreground`       | `oklch(0.148 0.004 228.8)`   | `oklch(0.27 0.035 60)`  | `oklch(0.955 0.008 250)`     | Body text                   |
| `card`             | `oklch(1 0 0)`               | `oklch(0.975 0.018 85)` | `oklch(0.195 0.014 258)`     | Comment cards, panels       |
| `popover`          | `oklch(1 0 0)`               | `oklch(0.975 0.018 85)` | `oklch(0.195 0.014 258)`     | Menus, highlight toolbar    |
| `secondary`        | `oklch(0.967 0.001 286.375)` | `oklch(0.915 0.03 82)`  | `oklch(0.24 0.016 258)`      | Secondary buttons           |
| `muted`            | `oklch(0.963 0.002 197.1)`   | `oklch(0.915 0.03 82)`  | `oklch(0.22 0.016 258)`      | Code blocks, subtle fills   |
| `muted-foreground` | `oklch(0.45 0.022 240)`      | `oklch(0.46 0.04 65)`   | `oklch(0.73 0.018 250)`      | Metadata, timestamps, hints |
| `accent`           | `oklch(0.95 0.006 235)`      | `oklch(0.895 0.032 82)` | `oklch(0.25 0.018 258)`      | Hover/selected row bg       |
| `destructive`      | `oklch(0.577 0.245 27.325)`  | as Light                | `oklch(0.704 0.191 22.216)`  | Delete annotation, errors   |
| `border`           | `oklch(0.91 0.008 240)`      | `oklch(0.84 0.035 80)`  | `oklch(0.88 0.02 250 / 12%)` | Dividers, outlines          |
| `input`            | `oklch(0.86 0.01 240)`       | `oklch(0.82 0.035 80)`  | `oklch(0.88 0.02 250 / 18%)` | Field borders               |

### Sidebar

`sidebar-primary`, `sidebar-primary-foreground` and `sidebar-ring` come from the accent too.

| Token                       | Light                      | Sepia                   | Dark                         |
| --------------------------- | -------------------------- | ----------------------- | ---------------------------- |
| `sidebar`                   | `oklch(0.972 0.004 240)`   | `oklch(0.932 0.028 84)` | `oklch(0.13 0.012 258)`      |
| `sidebar-foreground`        | `oklch(0.148 0.004 228.8)` | `oklch(0.27 0.035 60)`  | `oklch(0.955 0.008 250)`     |
| `sidebar-accent`            | `oklch(0.94 0.008 240)`    | `oklch(0.89 0.032 82)`  | `oklch(0.22 0.018 258)`      |
| `sidebar-accent-foreground` | `oklch(0.18 0.012 240)`    | `oklch(0.27 0.035 60)`  | `oklch(0.955 0.008 250)`     |
| `sidebar-border`            | `oklch(0.91 0.008 240)`    | `oklch(0.84 0.035 80)`  | `oklch(0.88 0.02 250 / 12%)` |

### Charts (teal ramp, same in both themes)

`chart-1` `oklch(0.855 0.138 181.071)` → `chart-2` `oklch(0.704 0.14 182.503)` → `chart-3` `oklch(0.6 0.118 184.704)` → `chart-4` `oklch(0.511 0.096 186.391)` → `chart-5` `oklch(0.437 0.078 188.216)`

Only relevant if mdgloss adds reading stats later.

### Accents (`[data-accent]`)

Three selectable accents persisted in `localStorage` (`mdgloss.accent`), applied as `data-accent="cobalt" | "signal" | "mono"` on `<html>`. They override `--primary`, `--primary-foreground`, `--sidebar-primary`, `--sidebar-primary-foreground`, `--link`, `--ring`, and `--sidebar-ring` across all three themes (all ≥ 4.88:1 contrast on primary fills and ≥ 3:1 focus rings):

| Accent (`data-accent`)   | Light     | Sepia     | Dark      |
| ------------------------ | --------- | --------- | --------- |
| Cobalt (`cobalt`)        | `#1B4DFF` | `#1743DB` | `#6B93FF` |
| Signal Orange (`signal`) | `#C2410C` | `#B83B09` | `#FF8042` |
| Mono Ink (`mono`)        | `#181B22` | `#2B2218` | `#E8ECF4` |

### mdgloss extension: highlight colors

Not part of the preset. Add these to `src/index.css` alongside the preset vars. Translucent `--highlight-*` tokens keep prose text readable; opaque `--highlight-*-solid` ink tokens drive margin dots, leader lines, spine ticks, and filter pills.

```css
:root {
  --highlight-yellow: oklch(0.93 0.16 95 / 55%);
  --highlight-green: oklch(0.88 0.14 150 / 50%);
  --highlight-pink: oklch(0.85 0.12 0 / 45%);
  --highlight-purple: oklch(0.82 0.1 300 / 45%);
  --highlight-yellow-solid: #a87700;
  --highlight-green-solid: #0e9f6e;
  --highlight-pink-solid: #e11d48;
  --highlight-purple-solid: #7c3aed;
}
[data-theme="sepia"] {
  --highlight-yellow-solid: #9c6d00;
  --highlight-green-solid: #0f875b;
  --highlight-pink-solid: #c81e4b;
  --highlight-purple-solid: #6d28d9;
}
.dark {
  --highlight-yellow: oklch(0.75 0.15 95 / 35%);
  --highlight-green: oklch(0.7 0.14 150 / 35%);
  --highlight-pink: oklch(0.68 0.15 0 / 35%);
  --highlight-purple: oklch(0.65 0.13 300 / 35%);
  --highlight-yellow-solid: #facc15;
  --highlight-green-solid: #34d399;
  --highlight-pink-solid: #fb7185;
  --highlight-purple-solid: #a78bfa;
}
```

Rules:

- Yellow is the default highlight.
- Four colors max. More colors means users stop remembering what each one means.
- Never use cyan for a highlight; it reads as UI selection.
- Color is never the only signal. A highlight with a comment also gets a small marker in the margin.

## 4. Typography

Two fonts, both picked in Settings (header gear or the palette's "Settings" command). A change applies at once and is saved in `localStorage` (`mdgloss.fonts`).

| Setting        | Variable      | Default           | Used for                                                         |
| -------------- | ------------- | ----------------- | ---------------------------------------------------------------- |
| Interface font | `--font-sans` | **IBM Plex Sans** | App UI, document body and headings (`font-sans`, `font-heading`) |
| Editor font    | `--font-mono` | **Obel Mono**     | Inline code and code blocks (`font-mono`)                        |

- Editor font options: Obel Mono, JetBrains Mono, Geist Mono.
- Interface font options: IBM Plex Sans, Geist, Figtree, Atkinson Hyperlegible Next, Manrope, Google Sans, Google Sans Flex, Space Grotesk, Instrument Sans, Hanken Grotesk, Onest, DM Sans, Public Sans.
- The list lives in `src/fonts/catalog.ts`; `src/fonts/useFonts.ts` loads the choice and sets the variable on `<html>`. Fallbacks: `ui-monospace, Consolas, monospace` and `"Segoe UI", system-ui, sans-serif`.
- Every font is bundled; the app works offline, so no Google Fonts CDN. Fontsource variable packages, except Obel Mono, which is in `src/assets/fonts/obel-mono/` with its `OFL.txt`.
- Only the two defaults load at startup (`src/main.tsx`). Others load when chosen, or while Settings is open so each option shows in its own font.
- A saved font that is unknown or fails to load falls back to the default.

### Reading view scale

The document is set larger than the UI.

| Element                  | Size                      | Line height | Weight    |
| ------------------------ | ------------------------- | ----------- | --------- |
| Body paragraph           | 17px (`text-[17px]`)      | 1.7         | 400       |
| H1                       | 32px                      | 1.2         | 700       |
| H2                       | 24px                      | 1.3         | 600       |
| H3                       | 20px                      | 1.4         | 600       |
| Inline code / code block | 14.5px                    | 1.6         | 400, mono |
| Measure (line length)    | `--reader-measure` (68ch) |             |           |

### UI scale

| Element                                                      | Class                                                      |
| ------------------------------------------------------------ | ---------------------------------------------------------- |
| Menus, Classic sidebar, cards                                | `text-sm`                                                  |
| Gloss Rail sidebar rows, pills                               | `text-xs`                                                  |
| Comments in the Gloss Rail margin, "text not found" comments | `text-[13px] leading-snug`                                 |
| Metadata, timestamps                                         | `text-xs text-muted-foreground`                            |
| Counts, section numbers, dates in the Gloss Rail margin      | `text-[11px]` (the smallest size)                          |
| Panel titles                                                 | `text-sm font-medium`; `text-xs` in the Gloss Rail sidebar |

### Reader tokens

The reading view (`src/markdown/markdown.css`) takes its body and heading fonts, size and measure only from these variables, set on `:root` in `src/index.css`. Code uses `--font-mono`. A font swap or a reader setting changes the token, not the reader styles.

| Token                   | Value              | Use                                          |
| ----------------------- | ------------------ | -------------------------------------------- |
| `--font-reader`         | `var(--font-sans)` | Document body text                           |
| `--font-reader-heading` | `var(--font-sans)` | Document headings H1–H6                      |
| `--reader-size`         | `17px` (Medium)    | Body size; the heading scale derives from it |
| `--reader-measure`      | `68ch`             | Line length of the text column               |

Today both follow the interface font. They are separate tokens so a reading font can differ from the UI later without touching the reader styles.

**Text size** is a setting: Small (15px), Medium (17px, the default) and Large (19px), in Settings and in the palette ("Text size: …"). It changes only `--reader-size`, through `data-text-size` on `<html>`, and is saved in `localStorage` (`mdgloss.textSize`). The app's own text keeps its size. The text at the top of the reader stays there when the size changes.

`--reader-measure` is in `ch`, so it depends on the font size of the element that uses it. The masthead and the grid that holds the text and the margin carry the reader's size for that reason: the line is 68ch at every size, and equally long with and without the margin, when the window has the room.

## 5. Layout

Users can toggle between **Gloss Rail** (`rail`) and **Classic** (`classic`) layouts in Settings (`localStorage` key `mdgloss.layout`).

### Gloss Rail layout

```
┌──┬──────────┬─┬───────────────────────────────────────────┐
│R │ Sidebar  │S│  Masthead (folders · read time)           │
│a │ Sections │p│  Filter pills (All · Y · G · P · V | Orph)│
│i │ Files    │i├───────────────────────────────┬───────────┤
│l │          │n│   01 Section heading          │ ●───│ note│
│  │ (follows │e│      Document (68ch)          │           │
│42│  theme)  │24│                              │ ●───│ note│
│px│          │px│                              │           │
└──┴──────────┴─┴───────────────────────────────┴───────────┘
```

- **Zero top header bar, and nothing floating over the text.** Vertical space goes to the document; actions live on the rail. Only the undo bar appears over the page, for a few seconds.
- **42px Left Icon Rail:** toggles Sections / Files sidebar panes (clicking the active pane collapses the sidebar; the open pane's button has the `sidebar-accent` fill and 2px `primary` inset bar of a current row), then Jump (the palette, `Ctrl/Cmd+K`), Focus mode, and the highlights list (`N`) with the number of highlights under its icon. Theme and Settings (`Ctrl/Cmd+,`) sit at the bottom. While a colour filter is on, a Clear filter button with a dot in the filter's color shows below it, so the filter can be seen and cleared at any scroll position.
- **Theme-matched collapsible sidebar:** follows Light, Sepia, and Dark (never dark-only). Sections tab shows numbered `01`/`02`/`03` H2 headings synced with the prose, and the number of highlights in each section. A section number is mono in `primary`; a count is a neutral outlined pill. A document that numbers its own H2s ("1. Setup") gets no numbers from us, in either place. Files tab shows the workspace tree: files line up with the folder icons and nested ones sit further in, and a folder stays closed until it is opened again, also when the pane or the mode changes. The pane's title stays in view while its list scrolls, and "Open folder" and "Open file" are in the footer. Below 800px of window width the sidebar is closed and opens as a `Sheet` (256px) over the text; picking a file or a heading closes it. A wider window shows it again as it was.
- **Live vertical Gloss Spine (24px):** shows a live viewport bracket in `--primary` and clickable proportional colored ticks (`--highlight-*-solid`) for every highlight in the document, dimming non-matching ticks when filtered. Every target is at least 24×24px and none overlap: ticks closer than that share one, and each click goes to the next highlight in it (`groupTicks` in `src/focus/reading.ts`).
- **Document Masthead:** the file's folders in `muted-foreground`, reading time, and interactive highlight-color filter pills (`All`, Yellow, Green, Pink, Purple) that dim non-matching highlights across prose, spine, and margin, plus an inline "N not found" pill that switches the right margin to the "Text not found" list.
- **Unboxed Leader-Line Marginalia (`───●───│`):** each comment has a 1px line in its highlight's color from the edge of the text, at the highlight's own line, to the comment. The line is straight when the two are level and bends when the comment was pushed down. It is at 40% until the comment or its highlight is linked (below). ≥24×24px dot hit targets and no card shadows.
- **Undo bar (`Ctrl/Cmd+Z`):** appears for 8 seconds after a highlight is deleted. Only the bar goes away: `Ctrl/Cmd+Z` still brings the highlight and its comment back until the next delete or until another file opens.

### Title bar

- The file's name shows in at most two places. In the Gloss Rail layout they are the title bar and its row in the Files pane, in the Classic layout the header and that row, and in focus mode the title bar and the pill. The masthead gives only the folders; its tooltip has the full path.
- Windows: mdgloss draws its own (`src/titlebar/`), because the native one can't show the app's colors. It is 32px high and shows "mdgloss — file.md" on the left and minimise, maximise and close on the right. An empty part of it drags the window; a double-click maximises. The Classic header takes its place there, with the same window buttons. Turned on by `decorations: false` in `src-tauri/tauri.windows.conf.json` and `Platform.windowFrame`.
- macOS and Linux keep the native title bar, with "file.md — mdgloss" as its text.

### Classic layout

```
┌──────────┬─────────────────────────────────────────────┐
│ Sidebar  │  Header (breadcrumb · chips · actions)      │
│ Files    ├────────────────────────────────┬────────────┤
│ Outline  │                                │ ● card     │
│ Bookmarks│      Document (68ch)           │   card     │
│          │                                │ ●  margin  │
│ 260px    │   centered, scrolls with →     │  16rem     │
└──────────┴────────────────────────────────┴────────────┘
```

- Shell is `h-dvh overflow-hidden`; each pane scrolls on its own (`ScrollArea`).
- Left sidebar: shadcn `Sidebar`, collapsible to icons. `Tabs` for Files / Outline (Bookmarks later), hidden when collapsed. Files holds the folder tree. Outline lists the open file's headings, indented by depth, with the number of highlights in each heading's section (up to the next heading) as a badge. The heading in view is marked (`isActive` plus a 2px `primary` inset bar); a click scrolls the reader to it. Heading extraction lives in `src/markdown/headings.ts` so the command palette can list the same headings.
- Right margin (`src/margin/`): scrolls with the document. A comment card sits level with the first `mark` of its highlight; a highlight with no comment gets a dot in a narrow gutter at the margin's left edge instead. Cards (and dots) that would overlap are pushed down, 8px apart (2px for dots), and always stack in document order. The maths is `layoutMargin` in `src/margin/layout.ts`; `MarginNotes` measures the marks and boxes and re-lays them when the document changes and on any resize of the article, the margin or a card (window, sidebar, font or size, images, a card expanding).
- Highlights list: every highlight, with "Text not found" at the end, in a right-hand `Sheet` (320px), opened at any width by the header's list button, `N` or the palette. Picking a card or "Edit comment" closes the sheet.
- Document column is centered with generous side padding (`px-8 py-12` desktop).
- Below ~900px (56rem) of reader width, a container query on the reader, the margin is hidden and the highlights `Sheet` is the way to the comments; commented highlights show the small comment marker inside the text column again. Below ~640px window width (web demo on phones), the sidebar also becomes a `Sheet` (800px in the Gloss Rail layout).
- Spacing follows Tailwind's 4px scale. Prefer `gap-*` on flex/grid over margins.

### Focus mode

```
┌────────────────────────────────────────────────────────┐
│▔▔▔▔▔▔▔▔▔▔▔ progress line (2px primary)                  │
│ (▤ 04-spacing.md  Ctrl K)                          ▕   │
│                                                    ▕─  │
│              Document (68ch), centered             ▕   │
│              highlights stay, no margin            ▕─  │
│                                                    ▕   │
│ (38% · 6 min left)             (▭ 5 highlights  N) ▕   │
└────────────────────────────────────────────────────────┘
```

- A second mode beside the default (annotate) one, for reading. Switch with the header's `BookOpen` button, `Ctrl/Cmd+.`, or the palette ("Enter focus mode" / "Leave focus mode"). `Esc` leaves it, but only when nothing else is open (palette, popover, sheet, dialog, highlight toolbar): `Esc` closes that first. `src/focus/mode.ts` stores the mode in `localStorage` (`mdgloss.mode`).
- Shows every highlight: a color filter set in the default mode has no controls here, so it is off until the reader leaves focus mode.
- Hidden: the sidebar, the header and the margin. The document is one centered column; commented highlights show the in-text comment marker, as below 900px.
- Over the reader (`src/focus/FocusChrome.tsx`), all `rounded-full` pills with a border, translucent `popover` fill and backdrop blur:
  - Along the top, the text fades out in a 48px strip of `background`, so it never runs under the pills. The reader has the same `scroll-padding`: a jump, `Tab` and Page Down stop below the strip.
  - Top left: the file name, which opens the palette. With a folder open, the palette is the only way to other files.
  - Bottom left: progress and time left ("38% · 6 min left", "100% · done" at the end), in `muted-foreground`. Time left is the words after the scroll position at 230 words per minute.
  - Bottom right: "5 highlights", which opens the highlights `Sheet`. The `N` key does the same, in both modes.
  - Along the top: a 2px `primary` line as wide as the progress.
  - On the right edge: a 4px `muted` track with a tick in the highlight's color per highlight, at its place in the document. The ticks are the same buttons as on the Gloss Spine (`src/focus/TickButtons.tsx`): a 24×24px target each, shared by ticks that are closer than that.
- The maths (word count, progress, time left, tick places, the key rule) is in `src/focus/reading.ts` and `src/focus/keys.ts` with tests; `FocusChrome` only measures the reader on scroll and resize.
- Highlighting and commenting are the same as in annotate mode: the toolbar and the comment popover.

## 6. Radius and elevation

- Base radius `--radius: 0.625rem`. Use the derived tokens (`rounded-lg`, `rounded-md`, `rounded-sm`), not raw pixel values.
- Highlights use `rounded-sm` with a tiny horizontal padding (`px-0.5`), so they look marked rather than boxed.
- Elevation is light: borders before shadows. What floats over the page (popovers, menus, dialogs, sheets, the highlight toolbar, the undo bar) gets `shadow-md`. Cards get `shadow-sm`, in the highlights list and the Classic margin. Nothing in the Gloss Rail margin or the reader casts one.
- Menus use the preset's translucent menu color with backdrop blur. Keep that; don't override menu backgrounds.

## 7. Icons

Lucide only (`lucide-react`). Default size `size-4` in UI, `size-3.5` in dense lists. Stroke stays at default.

Suggested mapping, so icons stay consistent:

| Concept             | Icon                                     |
| ------------------- | ---------------------------------------- |
| Highlight           | `Highlighter`                            |
| Comment             | `MessageSquare`                          |
| Bookmark            | `Bookmark` / `BookmarkCheck`             |
| Preview mode        | `BookOpen`                               |
| Focus mode          | `BookOpen`                               |
| Theme: Sepia        | `Sunset` (with `Sun`, `Moon`, `Monitor`) |
| Edit mode           | `PencilLine`                             |
| Folder / file       | `Folder` / `FileText`                    |
| Outline             | `ListTree`                               |
| Orphaned annotation | `Unlink`                                 |
| Export              | `Download`                               |
| Jump (palette)      | `Search`                                 |
| Clear color filter  | `FunnelX`                                |

## 8. Components and patterns

Use shadcn components before writing custom ones. Add with the CLI; don't copy from docs by hand.

**Header.** Sidebar toggle, then a breadcrumb: the folders from the open folder's name down to the file's parent in `text-muted-foreground`, and the file name in `font-medium` (a single file shows only its parent folder; the full path is the `title`). On the right, before the update, highlights-list, focus-mode (`BookOpen`), theme and settings buttons, two chips (`rounded-full bg-muted text-xs`): "N highlights" with `Highlighter`, and a muted "N not found" with `Unlink`, which opens the "Text not found" list in a `Popover`. Each chip shows only when its count is above zero.

**Floating highlight toolbar.** Appears above a text selection. `Popover`-styled container, four color swatches, a comment button, a bookmark button. Keyboard: `1`–`4` pick a color, `C` comments, `Esc` dismisses.

**Comment card.** In the highlights list: a `Card` with the quoted snippet (`text-xs text-muted-foreground`, left border in the highlight's color), comment body, timestamp, overflow menu (edit/delete). Selecting it scrolls the document to the anchor and pulses the highlight once.

**Margin card.** In the margin: no quote (the highlight is beside it), a 3px left border in the highlight's color, the comment clamped to 4 lines, the date, and the same overflow menu. A click expands or clamps the comment. The highlight being edited rings its card (or dot) in `primary`. A margin dot (`size-2`, the highlight's color) opens the highlight toolbar on its highlight.

**Linked highlight and comment.** Pointing at a highlight, or moving the focus to it, marks its comment (`muted` fill, full-strength leader line, a larger dot), and the other way round: the highlight gets a 2px underline in its solid color. `MarginNotes` sets it on the marks directly, so the document isn't rendered again on every hover.

**Text being commented on.** While the comment box is open on a new selection, the text keeps a yellow wash (the color it gets when saved) through the CSS Custom Highlight API, `::highlight(commenting)`. The box takes the browser's own selection away.

**Orphaned annotations.** Shown in their own collapsible section at the bottom of the highlights list with the `Unlink` icon. There, in the Gloss Rail margin and in the Classic header's popover they look the same (`OrphanList`): like a comment in the Gloss Rail margin, with a 2px left border in the highlight's color, on a `muted` background. Never shown as errors; the text just moved.

**Mode switch.** Preview ↔ Edit is a two-option toggle in the toolbar. Edit mode (CodeMirror) uses the same background and mono font tokens so switching doesn't flash.

**Command palette.** `CommandDialog` on `Ctrl/Cmd+K` (`src/palette/`); the same keys close it. Groups in this order, empty groups hidden: **Headings** of the open file (indented by level), **Files** in the open folder (folder path on the right), **Highlights** (the comment, or the quote when there is none, with a color dot), **Commands** (open file, open folder, open the highlights list, "Enter focus mode" or "Leave focus mode", settings, theme and text size with a check on the current one). Every word typed must appear in the label or its detail; matches at the start of the label rank first. **Files** come before **Headings** when the query matches a file's name. Each group shows 50 items at most. Bookmarks join when they exist.

**Empty states.** Short sentence plus one action, or two when the sentence offers a choice (primary first, the other `outline`). Example: "Nothing open." `[Open folder]` `[Open file]`.

### Form rules

- Group fields with shadcn `Field` / `FieldGroup`; don't hand-roll label/input spacing.
- Every input has a visible label.

## 9. Interaction and motion

- Use `tw-animate-css` utilities (included by the preset). Keep durations 120–200ms, ease-out.
- Respect `prefers-reduced-motion`: no scroll pulse, instant panel open.
- Focus rings come from `ring`/`outline-ring/50` (set in the preset's base layer). Never remove focus outlines.
- The reader is where the keyboard rests. It takes focus when a file opens, on a mode switch, and after a jump (palette, Sections, spine, highlights list), after a comment is saved or cancelled and after a delete or an undo, so Page Down, Space and the arrows always scroll the document (`focusReader` in `src/focus/reader.ts`). It shows its focus ring only when reached with `Tab`.
- Each highlight is one `Tab` stop, on its first `mark`. `Enter` or `Space` opens its toolbar and moves the focus there; when the toolbar or the comment box closes, the focus is back on the highlight.
- Labels use three words: "highlights", "comments" (the text on a highlight) and "text not found" (a highlight whose text is gone). Not "notes", "glosses" or "orphans".
- Everything reachable by keyboard. Shortcuts shown in tooltips (`Tooltip` + `<kbd>`).
- No hover-only controls. Anything revealed on hover must also be reachable by focus.

## 10. Theming

- Settings: System (default, follows the OS), Light, Dark, Sepia. Pick one in the header theme menu or the palette ("Theme: …"). `src/theme.ts` stores the setting in `localStorage` (`mdgloss.theme`).
- Theme is `.dark` class on `<html>` for Dark and `[data-theme="sepia"]` attribute on `<html>` for Sepia (never a `.sepia` class, which collides with Tailwind v4's `filter: sepia(100%)` utility); Light has neither. `color-scheme` is `dark` only for Dark, so Sepia keeps light native controls.
- Accent is `[data-accent="cobalt" | "signal" | "mono"]` on `<html>`, persisted in `localStorage` (`mdgloss.accent`).
- In Tauri, sync the native window title bar via `getCurrentWindow().setTheme(...)` on theme change (`null` for System, so the window keeps following the OS) so there's no light bar over a dark app.
- **Sepia** is a light theme on warm paper. The `[data-theme="sepia"]` block in `src/index.css` overrides surfaces, text, lines, and highlight tokens; `markdown.css` darkens two syntax colors. Don't fork components for it, and don't write `sepia:` overrides.
- Sepia contrast (WCAG): `foreground` on `background` 12.5:1, on `muted` 11:1; `muted-foreground` on `muted` 4.7:1; links on `background` 4.6:1; every syntax color on the code fill ≥ 4.7:1. Scrollbars are `muted-foreground` at 70% on a clear track (at least 3:1), because the browser's own are white. Recheck these when a sepia token changes.
- Focus mode is independent of the theme: any theme works in either mode. Its pills and track use only the theme tokens.

## 11. Accessibility

- Body text on `background` passes WCAG AA in both themes with the preset values. Don't put text the user must read on `muted` at smaller than 13px.
- `muted-foreground` is for secondary info only, never for content the user must read to use the app.
- A highlight that a color filter hides keeps an underline of at least 3:1 on the page and on a code fill, in every theme (`muted-foreground` at 70%).
- Highlights must keep text at AA contrast. If a new highlight color is added, check it against `foreground` in both themes.
- Icon-only buttons need `aria-label`.

## 12. Rules for AI coding agents

When generating UI for mdgloss:

1. Use semantic tokens (`bg-background`, `text-foreground`, `bg-primary`, `border-border`, `bg-highlight-yellow`). No raw colors.
2. No manual `dark:` color classes. Tokens handle dark mode.
3. Add shadcn components with `bunx --bun shadcn@latest add <name>`; check `components/ui` first to avoid duplicates.
4. Fonts: `font-sans` / `font-heading` (interface font) for UI and text, `font-mono` (editor font) for code. Never name a font family in a component; read the variables.
5. Icons from `lucide-react` only, using the mapping in section 7.
6. Radius via `rounded-*` tokens only.
7. Use `Field`/`FieldGroup` for forms.
8. Document text stays within `max-w-[68ch]`.
9. No network-loaded fonts or assets in the desktop build.
10. Keyboard and focus support is part of "done", not a follow-up.
