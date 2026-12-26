# Handoff

From v0.0.8 (21 Nov 2026) to the v0.1.0 alpha (24–27 Dec). Written 21 November 2026, at the start of sprint 9; updated 22 November, when all sprint 9 code had merged into `sprint-9`; updated 14 December with the new alpha date, and 26 December with the hand checks for the alpha on Windows.

Every sprint uses the same flow: a `sprint-N` branch from `main`, one stacked PR per step (the first targets `sprint-N`, each later PR targets the one before it), merged bottom-up, then `sprint-N` → `main` in one PR and a `vX.Y.Z` tag. When merging a stack by hand: retarget the next PR to `sprint-N` first, then merge without `--delete-branch` (the repo deletes head branches itself; `--delete-branch` once closed the next PR instead of retargeting it).

Before every push, run all `ci.yml` steps locally, including `cargo fmt --all -- --check` (see the Checks section in [CLAUDE.md](CLAUDE.md)).

## Where things stand

| Version | What                                                                                                                                             | State                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 0.0.5   | Comments, notes panel                                                                                                                            | Published                                                                                        |
| 0.0.6   | Live reload, exact re-anchoring, "Text not found" list                                                                                           | Published 21 Nov (came into `main` with 0.0.7, [#67](https://github.com/Jaival/mdgloss/pull/67)) |
| 0.0.7   | Tauri updater, reopen last folder or file                                                                                                        | Published 21 Nov. First signed release; older versions can't update themselves                   |
| 0.0.8   | Deleted-file notice ([#70](https://github.com/Jaival/mdgloss/pull/70)), docs and schedule ([#72](https://github.com/Jaival/mdgloss/pull/72))     | Published 21 Nov as Latest ([#73](https://github.com/Jaival/mdgloss/pull/73))                    |
| 0.1.0   | Alpha: UI plan steps 1–9 and the gate script ([#75](https://github.com/Jaival/mdgloss/pull/75)–[#83](https://github.com/Jaival/mdgloss/pull/83)) | All merged into `sprint-9`. The rest is in open PRs, see [Release 0.1.0](#release-010-in-order)  |

The v0.0.8 release was checked: `latest.json` has 9 platform entries, each with a signature; the NSIS, MSI and macOS keys point at their own bundles. `releases/latest/download/latest.json` returns 0.0.8, and the `api.github.com/.../assets/<id>` URLs download with `Accept: application/octet-stream` (the open question from 0.0.7).

## Waiting on people

1. **First real update test.** An installed v0.0.7 should show "Restart to update to 0.0.8" and install it. `updates.ts` saves the check time before it checks (`localStorage` key `mdgloss.lastUpdateCheck`), so a v0.0.7 that already checked today waits up to a day. Then: the version reads 0.0.8, and deleting the open file shows the notice. Repeat on macOS if possible. If no button shows after a day, the check failed silently (no notice yet, see Updater UX below); start from the manifest URL, the asset URLs and the signatures in `latest.json`.
2. **The checks only a person can do**, on the 0.1.0 installers from the draft release: see [Left for a person](#left-for-a-person).

## Release 0.1.0, in order

The code for the alpha sits in one stack of open PRs. Merge from the bottom up. Before each merge, retarget the PR to `sprint-9`; merge without `--delete-branch`.

1. [#88](https://github.com/Jaival/mdgloss/pull/88) alpha replan, with the web demo and browser tests
2. [#95](https://github.com/Jaival/mdgloss/pull/95) Gloss Rail
3. [#98](https://github.com/Jaival/mdgloss/pull/98) linked highlights and comments
4. [#99](https://github.com/Jaival/mdgloss/pull/99) polish
5. [#100](https://github.com/Jaival/mdgloss/pull/100) text size
6. [#101](https://github.com/Jaival/mdgloss/pull/101) version 0.1.0
7. [#102](https://github.com/Jaival/mdgloss/pull/102) fixes from the hand checks, and this update
8. `sprint-9` → `main` in one new PR, with green CI
9. Tag `v0.1.0` on `main` and push the tag ([RELEASING.md](docs/RELEASING.md)). The workflow makes a draft release.
10. Do the checks under [Left for a person](#left-for-a-person) on the draft's installers. Publish when they pass.
11. After the tag: the Dependabot PRs [#52](https://github.com/Jaival/mdgloss/pull/52), [#97](https://github.com/Jaival/mdgloss/pull/97) (bun) and [#89](https://github.com/Jaival/mdgloss/pull/89) (cargo).

### Checked on Windows, 26 December

On a release build of the stack, with its own app identifier so it didn't touch the installed copy. The app was driven by script on throwaway folders, and by real mouse and keys for the window.

- **Live reload:** paragraphs added and removed above the view, edits in a list, a quote changed and changed back ("Text not found"), saves that replace the file, files and folders created, renamed and deleted, the deleted-file notice in every order.
- **Annotations:** the six selections of the release checklist, colours, comments, delete and undo, a sidecar changed or broken from outside, two windows, app storage in a read-only folder and the move back.
- **Last-open:** a folder, a single file with its images, a renamed folder, a deleted file.
- **Gloss Rail and Classic:** title bar (drag, resize, snap, the three buttons), themes, accents, text size, fonts, focus mode, palette, sections, orphans in the margin, narrow window, and what survives a restart.

Three faults came out, all fixed in [#102](https://github.com/Jaival/mdgloss/pull/102):

- The text jumped by a paragraph when one was added above the view.
- After one unreadable read of the sidecar, "Highlights not reloaded" stayed and later changes didn't load.
- A comment added to an existing highlight while the sidecar couldn't be written was lost on the next save.

### Left for a person

Windows:

- [ ] The installer, SmartScreen, and the version in **Installed apps**. For a minor release, the `.msi` too.
- [ ] The update test above (0.0.7 → 0.0.8), and 0.1.0 offered to an installed copy after publishing.
- [ ] **Open folder** and **Open file** through the standard Windows dialog. They work, but the test PC replaces that dialog with its file manager's own.
- [ ] A web link opens the browser.
- [ ] **System** theme when Windows switches between light and dark (checked with an emulated change only).
- [ ] A maximised window leaves the taskbar free (the test PC reported no taskbar area).

macOS: everything in [MACOS-TESTING.md](docs/MACOS-TESTING.md), including which Gatekeeper step worked. No part of 0.1.0 has run on a Mac; WebKit is only covered by the browser tests.

## Sprint 9 (weeks 8–10, 23 Nov – 13 Dec)

The plan is [docs/UI-PLAN.md](docs/UI-PLAN.md). Every step is built, reviewed and merged into `sprint-9` (CI green on each PR). The hand checks in the table are done on Windows, see [above](#checked-on-windows-26-december).

| Step                                             | PR                                               | Hand checks (full list in the PR)                                                                 |
| ------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 1 Tokens                                         | [#75](https://github.com/Jaival/mdgloss/pull/75) | none (no visual change)                                                                           |
| 2 Header: breadcrumb, highlight and orphan chips | [#76](https://github.com/Jaival/mdgloss/pull/76) | 6+ orphans, one a long URL quote: popover scrolls, delete works, card not cut off                 |
| 3 Sidebar Files / Outline tabs                   | [#77](https://github.com/Jaival/mdgloss/pull/77) | heading in view marked; click scrolls                                                             |
| 5 Command palette                                | [#78](https://github.com/Jaival/mdgloss/pull/78) | heading inside a blockquote; note jump with the toolbar open                                      |
| 4 Margin notes                                   | [#79](https://github.com/Jaival/mdgloss/pull/79) | cards vs mockup A; reader width across 56rem; long card expands; font size, images, reload        |
| 7 Sepia theme                                    | [#80](https://github.com/Jaival/mdgloss/pull/80) | header, sidebar, palette, code block, 4 highlight colours, focus ring                             |
| 8 Font pickers (Settings)                        | [#81](https://github.com/Jaival/mdgloss/pull/81) | Obel Mono in code; both choices survive a restart; previews in their own font                     |
| 6 Focus mode                                     | [#82](https://github.com/Jaival/mdgloss/pull/82) | Esc order; mode survives restart; progress, ticks; reading place kept on switch; `Cmd+.` on macOS |
| Gate script                                      | [#83](https://github.com/Jaival/mdgloss/pull/83) | `bun run gate mini <reading folder>`                                                              |

Step 9 (docs) went in with each step. Fonts (step 8) came in this sprint after all: an editor (mono) and an interface (sans) font in a new Settings dialog, all bundled; see DESIGN.md section 4.

The 13 December date was missed. Decided 14 December: Jaival tests from 24 December, and bookmarks move to version 1.1 ([schedule](docs/SPEC.md#phase-2-complete-the-features-14-december-2026--31-january-2027)). Until then: demo documents, browser tests and tests for `useAnnotations.ts`, which need no hand testing.

### Week 11 (16 Dec): demo documents and browser tests

Three stacked PRs on #88, for v0.1.0: [#91](https://github.com/Jaival/mdgloss/pull/91) `DemoFileSystem`, the `Platform` seam and the web demo build (`bun run dev:demo`); [#92](https://github.com/Jaival/mdgloss/pull/92) Playwright on Chromium, WebKit and Firefox in a new CI job; [#93](https://github.com/Jaival/mdgloss/pull/93) 17 tests for the save queue and sidecar watch in `useAnnotations.ts`. Merge bottom-up; if #88 merges first, retarget #91 to `sprint-9`.

What the tests found:

- **No bugs in the sprint 9 code.** The browser tests (open, select, highlight, comment, change colour, delete, reload) pass on all three engines, 60 of 60 runs with `--repeat-each=4`. The save-queue tests pass, and removing each guard in `useAnnotations.ts` once made a test fail, so they do check the guards.
- **WebKit** (stand-in for the macOS webview) behaves like Chromium for selection, the toolbar, the comment popover and the margin. Not a substitute for the macOS release check: no native dialogs, fonts or the updater there.
- **Not covered by any test, still hand checks:** what reaches the desktop only through Tauri (dialogs, `restore_open`, images, the asset protocol, live reload from a real watcher, the updater), and visual layout (margin cards, sepia, focus mode).
- **App.tsx now goes through `platform/tauri.ts`** for every Tauri call. The calls are unchanged, but the hand checks on 24 Dec are the first desktop run of #91.

Still open besides the release:

1. **Mini-gate** (was due 13 Dec): `bun run gate mini <reading folder>...` ([how](docs/DOGFOODING.md#checking-the-gates)). Kept as is: week 7 had no use (reason in [DOGFOODING.md](docs/DOGFOODING.md#missed-days)), so it fails; the decision was to accept that, not move the gate.
2. Write down the 10 most annoying problems in DOGFOODING.md.

How sprint 9 was built, in case it helps next time: independent steps ran in parallel worktree threads (each kept its UI in new files and changed only its own block of `App.tsx`), then were rebased into one stack. Conflicts were only import lines and one union type.

## Open decisions and checks

- **Updater UX:** no "check now" command and no notice when a check fails. Decide after the first real update.
- **Notes panel** is now a `Sheet` at every width (#79), not only below ~900px: it is the only list of orphaned highlights. The margin hides below 56rem of reader width.
- **Focus mode** (#82): no visible leave control (mouse users leave via the file pill → palette); `Ctrl+B` still toggles the hidden sidebar; hints say "Ctrl" on macOS.
- **Fonts** (#81): a saved non-default font shows IBM Plex Sans until it loads; a font that fails to load resets the saved choice. Removing the `:root` font defaults in `index.css` would break every font (Tailwind emits a self-referencing `--font-sans` in `@layer theme`).
- **Outline** (#77): a short last section may never be marked as in view; the mark updates on scroll, not on image load or resize.
- **The open file deleted on disk** keeps its last version with a notice, and new highlights are blocked. Existing ones can still be edited or deleted; those edits save to the sidecar of a file that is gone. On Linux, inotify may drop the watch on a deleted file, so a restored file isn't seen until reopened.
- **Re-anchored offsets aren't saved.** Revisit with fuzzy matching (week 15), which needs `approximate` stored.
- **Re-attaching an orphaned highlight** isn't built (week 15). The menu only deletes.
- **Comment popover stays open across a reload** and can drift.
- **A sidecar created elsewhere** before this app ever saved isn't picked up until the file is reopened. So with two windows on a file without highlights, the second one doesn't show the first one's highlight until it saves.
- **A highlight deleted while the sidecar can't be written** comes back after a restart: app storage can't say what was deleted.
- **Web demo, for week 24–25:** GitHub Pages needs a Vite `base` for the repo path; the demo has no "reset samples" (clear site data does it); "Open file" says the demo opens its samples only. The production bundle is 850 kB (Vite warns above 500 kB); worth code-splitting before the demo goes public.
- Closed in sprint 9: orphans are easy to miss (#76), notes `Sheet` below ~900px (#79), no notes shortcut (#82), serif reading font (none; the reader follows the interface font, #81).
- Carried over: card quote shows raw markdown; "Edit comment" in the highlights list, chosen with the mouse, opens the comment box without the focus in it (with the keyboard it works); tooltip for an unreadable sidecar.

## History

Earlier sprints, in short. PR numbers link the details.

- **0.0.5** (31 Oct): sidecar three-way merge with atomic writes (#36), release checklist (#37), dogfooding log (#38); per-field merge (#42), toolbar ignores text fields (#43), comment popover (#44), margin marker (#45), notes panel (#46).
- **0.0.6**: exact re-anchoring with `findQuote` (#53), "Text not found" section (#54), file and tree reload (#55), sidecar reload (#56).
- **0.0.7**: Tauri updater (#60), reopen last folder or file (#61), testing guides (#62), README feedback ask (#63), updater public key `F617EB7D3DA3947E` (#66; private key and password are repository secrets).
- **0.0.8**: deleted-file notice (#70), version (#71), docs refresh and the new schedule: alpha on 13 Dec with the UI plan, edit mode after launch (#72).
- **0.1.0** (sprint 9): reader tokens (#75), header chips (#76), sidebar outline (#77), command palette (#78), margin notes (#79), sepia theme (#80), font pickers (#81), focus mode (#82), gate script (#83).
