# Testing mdgloss on Windows

Thanks for helping! mdgloss is a Markdown reader: you open `.md` files, highlight text and add comments, and the highlights are saved next to the file. It's an early test build, so things will break. That's the point.

This takes about 30 minutes. You don't need to know Markdown or code. Write down what you see as you go, and use the report template at the end.

## What you need

- A Windows 10 or 11 PC.
- The installer: `mdgloss_<version>_x64-setup.exe` from the release link I send you.
- The test files: download https://github.com/Jaival/mdgloss/archive/refs/heads/main.zip, unzip it, and copy the folder `docs\release-check` to your Desktop. Rename the copy to **`mdgloss check ö`** (the space and the `ö` are on purpose).

## 1. Install

1. Run the `setup.exe`. Windows will warn you, because the app isn't signed yet. **Write down the exact words of the warning.** Then get past it:
   - Edge or Chrome may block the download first: choose **Keep** (in Edge: **…** → **Keep** → **Show more** → **Keep anyway**).
   - SmartScreen ("Windows protected your PC"): click **More info**, then **Run anyway**.
   - **Write down which of these you saw.**
2. Finish the installer and start mdgloss from the Start menu.
3. Open **Settings → Apps → Installed apps**, find mdgloss and write down the version.

## 2. Open files

1. Click **Open folder** and pick `mdgloss check ö`. On the left you should see `lecture.md` and a `week2` folder with `notes.md` in it. Nothing else.
2. Click `week2\notes.md`. It should show formatted text.
3. Click `lecture.md`.

## 3. Does it look right? (`lecture.md`)

- Headings, **bold**, _italic_, a list, a table and a footnote all look normal.
- The code block has coloured text.
- `©` and `é` show as those letters, and `2 * 2 * 2` shows without backslashes.
- The logo shows twice (the second one small). A missing image shows an "Image not found" box.
- Links: **Back to the top** scrolls up. **The Tauri website** opens your browser. **Week 2 notes** opens that file in mdgloss. **The logo file** shows the file in File Explorer.
- The title bar is the app's own: it shows **mdgloss — lecture.md** on the left and minimise, maximise and close on the right.
  - Drag it to move the window, drag it to the top or a side of the screen to snap, and double-click it to maximise and restore.
  - Drag each edge and corner of the window to resize it.
  - Try all three buttons. **Close** turns red under the mouse.
  - The bar stays in **Focus mode** and in the **Classic** layout, where it is part of the header.
- Open **Settings** from the bottom-left rail icon (or press `Ctrl+,`):
  - Switch the theme (**System** / **Light** / **Sepia** / **Dark**). The title bar should match (white, warm paper or dark). With **System**, change Windows between Light and Dark (**Settings → Personalization → Colors**): the app and title bar follow.
  - Scroll to the middle of a long file and set **Text size** to **Large**, then **Small**: the text you were reading stays at the top, and the comments stay next to their highlights. Go back to **Medium**.
  - Try the three accents (**Cobalt**, **Signal Orange**, **Mono Ink**). In **Mono Ink**, links should stay underlined.
  - Toggle **Layout** between **Gloss Rail** and **Classic** to confirm both render cleanly, then switch back to **Gloss Rail**.
- In **Sepia**, the scrollbars are brown on paper, not white.
- Close the `week2` folder on the left, click **Sections** and then **Files** on the left rail: the folder is still closed. Open it again.
- Open a file and press `Page Down` before you click anything: the document scrolls.
- Open the command palette (`Ctrl+K` or the search icon on the left rail) and check that shortcuts show `Ctrl` (`Ctrl+K`, `Ctrl+,`, `Ctrl+.`).
- Try **Focus mode** (`Ctrl+.` or the rail icon): the right-edge highlight ticks should sit clear of the Windows scrollbar, and a click on one goes to its highlight. Scroll: the text fades out before it reaches the file name at the top. Press `Esc` or click **Exit** to leave.
- Make the window as narrow as it goes: the sidebar closes and the text keeps its width. Click **Sections** on the left rail: the list opens over the text, and closes when you pick a heading. Make the window wide again: the sidebar is back.

## 4. Highlights

1. Select some text with the mouse. A small toolbar appears: pick a colour. The text is now highlighted.
2. Try these selections, each one highlighted. Check that the highlight covers **exactly** what you selected, no more, no less:
   - A few words in the middle of a paragraph.
   - Text that crosses **bold** or _italic_ words.
   - From the end of one list item to the start of the next.
   - Across two cells of the table.
   - A few words in the code block.
   - Triple-click a paragraph and highlight it.
3. Click a highlight. Press `1`, `2`, `3`, `4` to change its colour. Press `Delete` to remove one — a floating **Undo** bar should appear at the bottom; click **Undo** or press `Ctrl+Z` to restore it, then delete it again. Wait until the bar is gone and press `Ctrl+Z`: the highlight still comes back. Press `Esc` to close the toolbar.
   - Without the mouse: press `Tab` until a highlight has an outline, press `Enter`, pick a colour with `1` to `4`. The outline is back on the highlight, and `Page Down` scrolls.
4. Check the vertical **Gloss Spine** to the left of the text: each highlight appears as a coloured tick you can click to jump to it. Where two ticks nearly touch, click twice: the second click goes to the next highlight. Use the colour filter pills above the document title to filter by one colour. Scroll down: a **Clear filter** button with a dot in that colour is on the left rail. Click it to show all highlights again.
5. Open `week2\notes.md` and highlight something there too.
6. In File Explorer, the `mdgloss check ö` folder should now have a hidden `.mdgloss` folder (turn on **View → Show → Hidden items**). So should `week2`.

## 5. Comments

1. Click a highlight and press `C` (or the comment button). Type a comment and press `Ctrl+Enter`.
2. The comment appears in the right margin, with a line to its highlight (a small comment mark instead when the window is narrow). Point at the comment: its highlight is underlined. Point at the highlight: its comment is marked.
3. Select new text and press `C` right away: you can comment, and it becomes a yellow highlight. The text stays marked while you type.
4. Open the highlights list from the left rail (or press `N`; in Classic layout, use the button at the top). It lists your highlights in order. Click one: the page scrolls to it. Use its menu to edit a comment and to delete a highlight — if you delete one while the list is open (including in a narrow window), the **Undo** bar should stay visible above the list and restore it on click or `Ctrl+Z`.

## 6. Does it remember?

1. Close mdgloss and start it again. Your chosen theme, text size, accent, and layout should still be active. Open the folder again: all highlights and comments are still there.
2. Start mdgloss a second time from the Start menu, so two windows are open. Open `lecture.md` in both. Add a highlight in one, then a different one in the other. Both windows should end up showing both.

## 7. Changes from outside the app

Open `lecture.md` in Notepad (right-click the file → **Open with → Notepad**), with mdgloss showing the same file.

1. Add a new line of text near the top, above one of your highlights, and save. mdgloss should update by itself, and the highlight should stay on the same words.
2. Change a word inside a highlighted bit and save. A **1 not found** pill should appear above the document; clicking it shows the highlight under **"Text not found"** in the margin (or at the bottom of the highlights list). Undo the change and save: it comes back.
3. In File Explorer, add a new file `test.md` to the folder, rename it, then delete it. The list on the left should follow each step.

## 8. Last test (deletes your highlights)

1. Close mdgloss. Delete the hidden `.mdgloss` folder inside `mdgloss check ö`.
2. Make the folder read-only for you. Right-click the folder in File Explorer → **Copy as path**. Open PowerShell and run (paste the path between the quotes):
   `icacls "<paste path>" /deny "${env:USERNAME}:(WD,AD)"`
3. Open mdgloss, open `lecture.md`, add a highlight. It should still work, and a notice above the document (or an icon at the top in Classic layout) should say the highlights are stored in the app instead.
4. Undo the read-only: `icacls "<paste path>" /remove:d $env:USERNAME`
5. Close mdgloss, start it again, open `lecture.md`, add another highlight. The icon should be gone and both highlights should be there.

## Report template

Copy this, fill it in and send it back. Screenshots help a lot (`Win+Shift+S`).

```
Windows version (Settings → System → About):
mdgloss version (Installed apps):

Install
- Warning text:
- What got me past it:

Problems (section number, what I did, what I expected, what happened):
1.
2.

Anything confusing or annoying, even if it worked:
```
