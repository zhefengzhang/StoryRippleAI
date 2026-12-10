# AGENTS.md — StoryRippleAI Contributor Guide

Working guide for contributors and AI coding sessions in this repository. Keep it concise: commands, architecture invariants, and pitfalls. For product overview see [README.md](README.md).

## Commands

```bash
npm install
npm run build          # Build all 7 targets (server, ui, contracts, plugin, tools, init-home)
npm run build:prod     # Production build without UI sourcemaps (required before release)
npm run ci             # Full gate: eslint / prettier / tsc / build / ci:arch / ci:schemas
npm run verify         # Fast pre-commit check scoped to git diff
npm run verify:full    # Full lint + full UI pixel baseline + schemas
npm run release        # Assemble release/dsh-novel-creator-<ver>.tgz and installers/
```

Run the development server locally (`--project` must point to the platform root, never a book directory):

```bash
node dist/server.mjs --project "/path/to/StoryRippleAI" --port 8767 --ui-dist dist/app
```

- Passing a book directory as `--project` will cause startup migration to rename its `项目.json` to `平台登记.json`.
- `dist/server.mjs` and `--ui-dist` resolve relative to the current working directory; always invoke from the repository root.
- Keep `TMP`/`TMPDIR`/`TEMP` writable (e.g. `TMP=./tmp/citmp npm run ci:schemas`) when running under restricted sandboxes.

## Architecture & Conventions

- **Monorepo packages**: `@contracts` (`packages/contracts`) → `@runtime` (`packages/runtime`) → `@server` (`packages/server`) / `@ui` (`packages/ui`), plus `apps/plugin` (DSH host + client plugin) and `templates/` (book-side templates).
- **Single source of truth**: API routes, slice shapes, and `schemas/` JSON fixtures are derived from `packages/contracts`. Run `npm run schemas` after contract changes and restart the server.
- **Imports**: Same-directory `./x`, cross-package via aliases (`@contracts`, `@runtime`, `@server`, `@ui`). Panels must not import each other; communicate via slices and events, and clean up all listeners/timers in `unmount()`.
- **Third-party dependencies**: Declare exact versions in the owning package's `package.json` (`ci:arch` enforces declared dependencies).
- **File size limits**: `ci:arch` warns over 400 lines and fails over 600 lines (`.css` soft 600 / hard 900). Split modules instead of adding lint/ts exemptions.
- **Unit tests**: Pure-function unit tests belong under `packages/runtime/test/` (not `src/`, to keep `core`/`domain` free of `node:` imports) and run via `npm run test:l1`. UI and server changes are verified against a live server.

## Styling (`vanilla-extract`)

All UI styles live in TypeScript (`*.css.ts`) under a strict 6-layer cascade (`reset < tokens < globals < components < ...`).

- **Layer precedence beats specificity**: Moving one rule from `globals` to a named layer makes it override all `globals` rules regardless of selector specificity. Check competing id/attribute rules before moving a family.
- **`selectors` keys**: Do not use descendant combinators inside `selectors` (e.g. `'& b'`); use `globalStyle(\`\${sym} b\`, ...)` instead.
- **Class symbols in DOM queries**: `style()` returns an un-dotted class name; prepend `.` before passing to `querySelector` / `closest` / `matches`.
- **Style verification**: Use `npm run css-eq -- <before.css> <after.css>` for selector-preserving refactors, and `npm run computed-diff` when migrating class symbols.

## Release Workflow

1. Bump version in `apps/plugin/package.json` (single source of truth).
2. Run `npm run build:prod && npm run release`.
3. Attach the generated ASCII-named release assets (`dsh-novel-creator-<ver>.tgz`, `install-windows.bat`, `install-macos.command`, `INSTALL.txt`) to GitHub Releases. Keep `*.bat` files in CRLF (`.gitattributes`).

## Operational Notes

- Never run write-path experiments against a real book directory; use an isolated temporary project root.
- Cross-volume directory moves (`rename` across drives) fail with `EXDEV`; always fall back to recursive copy + verify + source removal.
- Comment-only edits across multiple files may be skipped by git stat cache; run `npm run verify` / `git status` carefully.
