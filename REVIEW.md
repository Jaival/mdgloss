# Review rules

## Worst failure (always Important)

A change that loses or overwrites a user's highlights and comments. mdgloss never writes the user's Markdown; its only writes are annotation files (`src/annotations/store.ts:67-68`, `:130`), so the `.mdgloss/<name>.json` sidecar is the user's data. Each save merges the disk copy first (`src/annotations/store.ts:62-64`), a file that failed to load is never written (`src/annotations/useAnnotations.ts:8`, `:88`), and unreadable entries are written back unchanged (`src/annotations/format.ts:57-65`). This is a pattern: commit fe35ecd fixed a save that overwrote edits from sync, `git pull` or a second window. Treat any new write path as the same class: where does its base copy come from, and what does a failure or concurrent change do?

## Check these

- `src/annotations/merge.ts`: a deletion on either side wins. A new highlight field must be handled by `mergeFields`.
- `src/annotations/store.ts`: `AppDataStore.save` does not merge (`:126-131`), so a second writer there loses data. The move to the sidecar (`:187-203`) must not drop highlights.
- `src/annotations/format.ts`: keep unknown fields. Newer schema versions are refused (`:44-47`), never rewritten.
- `src/annotations/useAnnotations.ts`: saves are queued (`:94-95`). A stale `base` breaks the merge.
- `src-tauri/capabilities/default.json`, `src-tauri/src/lib.rs`: a wider fs scope lets the webview write outside picked paths. `allow_sidecar` grants only the sidecar folder (`src-tauri/src/lib.rs:137-143`).
- `src/fs/tauri.ts`: flag any new remove or write on a user file.

## Skip, formatting, nits

Skip `bun.lock`, `src/components/ui/` (shadcn), and what `.github/workflows/ci.yml` runs (format, lint, typecheck, test, build, cargo fmt, clippy, cargo test). `bun run format:check` runs `prettier --check .` and `.prettierignore` does not exclude root Markdown, so this file must be Prettier-clean. Nits (at most five): naming, comment wording. Never block on them.
