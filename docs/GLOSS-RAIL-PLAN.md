# Gloss Rail plan: fixes from the UI review

Decided 24 December 2026, after a full review of the Gloss Rail layout in the web demo (light, dark and sepia; 640 to 1400px; mouse and keyboard). The layout stays. This plan fixes what the review found.

## Direction

- **The document owns the page.** Nothing floats over the text in the default mode. Actions live on the rail.
- **Every state is visible where it can be changed.** A filter that is on can be seen and cleared at any scroll position.
- **The keyboard works from the first second.** Open a file, press Page Down.
- **A note and its highlight are one thing.** Pointing at one shows the other.

## Steps (one PR each, stacked)

### 1. Before the merge: `feat/gloss-rail` (#95)

| #   | Problem                                                                              | Change                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1 | Page Down does nothing until a click in the text.                                    | The reader takes focus when a file opens, on a mode switch, and after a jump from the palette, the Sections pane or the spine.                                |
| 1.2 | `N` works only in focus mode, but the rail and the palette show it everywhere.       | `N` opens the notes in both modes.                                                                                                                            |
| 1.3 | The command dock covers text, and the undo bar stacks on top of it.                  | Remove the dock. The rail gets a Jump button (`Ctrl/Cmd+K`) and the highlight count on its Notes button. The title bar and the masthead have the file name.   |
| 1.4 | A colour filter is invisible after scrolling and stays on in focus mode.             | While a filter is on, the rail shows a "Clear filter" button with the filter's colour. Focus mode has no filter controls, so it always shows every highlight. |
| 1.5 | Numbered headings get a second number ("01 1. Setup").                               | No section numbers when a document numbers its own H2 headings. The rule is per document, so the two schemes never mix.                                       |
| 1.6 | Close spine ticks overlap: half of them can't be clicked, and the targets are 17×16. | Ticks closer than 24px share one 24×24px target. Clicking it again goes to the next highlight in the group.                                                   |
| 1.7 | The Settings close button scrolls out of view.                                       | The header and the close button stay; only the settings scroll.                                                                                               |
| 1.8 | The window had the default Windows title bar.                                        | mdgloss draws its own on Windows, with the app and document name. macOS and Linux keep the native one.                                                        |

### 2. Notes and highlights belong together: `feat/linked-notes`

| #   | Problem                                                                                               | Change                                                                                                                               |
| --- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 2.1 | The leader line stops short of the text, and a note that was pushed down points at the wrong line.    | Hover or focus on a note marks its highlight, and the other way round. The line reaches the text column at the highlight's own line. |
| 2.2 | Two highlights on one line can show their notes in the wrong order.                                   | Order by document position, not by the dot's shifted anchor. Test in `layout.test.ts`.                                               |
| 2.3 | The selected text loses its mark while you write a comment on it.                                     | Keep it marked until the comment is saved or cancelled.                                                                              |
| 2.4 | Undo ends after 8 seconds.                                                                            | Only the bar goes away. `Ctrl/Cmd+Z` works until the next delete or until another file opens.                                        |
| 2.5 | Focus is lost after saving a comment or deleting a highlight, and highlights can't be reached by Tab. | Focus returns to the reader. Each highlight is one Tab stop; Enter opens its toolbar.                                                |
| 2.6 | Five words for two things (glosses, highlights, notes, orphans, "Text not found").                    | "Highlights", "comments" and "text not found", in every label.                                                                       |
| 2.7 | The sidebar stays open in a narrow window and squeezes the text to 277px.                             | Below 800px the sidebar closes and opens over the text.                                                                              |

### 3. Polish: `feat/rail-polish`

- **Rail and masthead:** a quieter active pane button; its own icon for Sepia (focus mode keeps `BookOpen`); masthead folders in muted text, so they stop looking like links; the file name in at most two places (the title bar and the Files pane, so not in the masthead).
- **Sidebar:** nested files indented further than their folder; "Open folder" and "Open file" on the buttons; closed folders stay closed when the pane changes; the Sections title stays in view; section numbers and highlight counts look different.
- **Reader:** themed scrollbars in sepia; an underline of at least 3:1 on filtered-out highlights; margin comments at 13px; one style for "text not found" comments.
- **Focus mode:** the file pill no longer covers the first line; ticks can be clicked.
- **Settings and palette:** a check on the current theme; "Gloss Rail" without "New"; Files above Headings when a query matches a file name.
- **`DESIGN.md`:** the colour table, text sizes and the shadow rule match the code again.

### 4. Text size: `feat/text-size`

A Small / Medium / Large setting in Settings and the palette. It changes only `--reader-size` (15 / 17 / 19px) and is saved as `mdgloss.textSize`. The heading scale and the margin follow, because both derive from it or re-measure on resize. The text column is 68ch at every size, and the reading place is kept.

## How each step is checked

- Logic goes in a pure function with a unit test (key rules, tick groups, own-number rule, margin order).
- Behaviour the review measured in the browser gets a Playwright test in `e2e/demo.e2e.ts`, so it can't come back.
- `DESIGN.md` and the Windows and macOS testing guides change in the same PR as the behaviour.
- The web demo can't show the Windows title bar. It is checked by hand from `WINDOWS-TESTING.md`.

## Order and dependencies

Step 1 is needed for the merge of #95. Steps 2 to 4 don't block it. Step 3 comes after step 2, because both change the margin and the labels. Step 4 is independent and can move forward.

## Risks

- **Focus (1.1, 2.5).** Dialogs and popovers give focus back on their own when they close. The reader must take it only when the closed overlay started a jump, or the two fight.
- **Highlights as Tab stops (2.5).** A document with 100 highlights has 100 stops. The spine and the palette stay the faster way.
- **Leader lines (2.1)** cross each other where many notes are pushed down. If that looks busy, show the line only for the note that is hovered or focused.

## Open decisions

- Whether the Classic layout stays after Gloss Rail ships. Every step here has to keep it working.
