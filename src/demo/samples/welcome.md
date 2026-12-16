# Welcome to mdgloss

mdgloss is a reader for markdown files. You can highlight text and write comments in the margin, and your files stay exactly as they were.

This is the web demo. It opens a folder of sample documents that already have a few highlights, so you can see how reading with notes feels.

## Try it

1. Select some text in this document.
2. Pick a colour in the toolbar that appears.
3. Click a highlight to change its colour, add a comment or delete it.

Your highlights are kept in this browser, so they are still here after a reload.

## Where notes are kept

The desktop app writes each file's notes to a small JSON file in a hidden `.mdgloss` folder next to it. The markdown file itself is never changed, so your notes travel with the folder and your files stay clean for git, Obsidian or any other editor.

> A note that changes the document is an edit. A note next to it is a reading.

## Keyboard

- `Ctrl+K` opens the command palette.
- `Ctrl+.` switches to focus mode.
- `Ctrl+B` hides the sidebar.
