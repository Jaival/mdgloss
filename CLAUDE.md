## Checks

- Typecheck: `bun run typecheck`
- Lint: `bun run lint`
- Test: `bun run test`
- Browser tests: `bun run test:e2e` (Playwright on the web demo; first run `bunx playwright install chromium webkit firefox`)
- Build: `bun run build`
- Format: `bun run format:check`
- Rust (in `src-tauri`): `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`
