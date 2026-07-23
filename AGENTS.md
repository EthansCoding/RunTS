# AGENTS.md — RunTS

RunTS is a desktop TypeScript playground: **CodeMirror 6** editor + React 19 UI, with user code compiled by **esbuild-wasm** and evaluated in a dedicated **Web Worker** (not the page), all wrapped in a **Tauri 2** native shell. The Rust backend is intentionally minimal — it just opens the window and registers `dialog` / `fs` / `store` plugins. All sandboxing lives in the frontend.

## Commands

Frontend (Vite + React):

```bash
npm install
npm run dev          # Vite only (http://localhost:1420) — no Tauri shell
npm run dev:tauri    # Vite + Tauri dev window with HMR
npm run typecheck    # tsc -b --noEmit  (project refs: app + node)
npm run lint         # oxlint (NOT eslint — no formatter configured)
npm run build        # tsc -b && vite build  → dist/
npm run preview      # serve the built dist/
```

Tauri / desktop builds (run on a Windows host with the Rust toolchain — see README for prerequisites):

```bash
rustup target add aarch64-pc-windows-msvc
npm run build:tauri:arm   # tauri build --target aarch64-pc-windows-msvc  → .exe + .msi + .nsis
npm run build:tauri       # tauri build (default host arch, x64)
```

There is **no test runner** configured. Don't try to run `npm test` — it does not exist.

## Architecture quirks

- **Vite dev port is fixed at 1420 with `strictPort: true`** in `vite.config.ts`. `src-tauri/tauri.conf.json` points `devUrl` at the same port. Changing one without the other breaks `tauri dev`.
- **Vite watch ignores `**/src-tauri/**`** — Rust edits never trigger a frontend reload. Restart `tauri dev` after Rust changes.
- **`esbuild-wasm` is excluded from Vite's dependency pre-bundling** — it uses top-level await. The WASM binary is served from `public/esbuild.wasm` and loaded at `/esbuild.wasm` inside the worker (`src/workers/ts-runner.worker.ts`). If you move it, update the `wasmURL` there.
- **CodeMirror 6 packages are excluded from `optimizeDeps`** to prevent silent `instanceof` failures from duplicate instances. All CM6 packages (`@codemirror/*`, `@lezer/*`) are in the exclude list in `vite.config.ts`.
- **CodeMirror 6 is used directly** (no Monaco). The editor is created imperatively in `EditorPane.tsx` and `TranspiledView.tsx` using `@codemirror/state` + `@codemirror/view`. Theme switching uses CM6 `Compartment` APIs. Syntax highlighting uses a custom `HighlightStyle` with CSS class names (not inline colors) to work in Tauri's WebView2.
- **Tauri CSP** (`src-tauri/tauri.conf.json`) whitelists `wasm-unsafe-eval`, `worker-src 'self' blob:`, and `connect-src 'self' ipc: http://ipc.localhost`. esbuild-wasm needs `wasm-unsafe-eval`; the TS worker needs `worker-src blob:`.
- **Tauri fs scope** (`src-tauri/capabilities/default.json`) is restricted to `$APPDATA/**`, `$APPCONFIG/**`, `$DOCUMENT/**`, `$DESKTOP/**`, `$HOME/**`. Don't expect cross-filesystem reads.
- **`src-tauri/icons/icon.icns` is a 0-byte placeholder** by design. Real macOS icons must be regenerated with `tauri icon` after cloning. Windows builds don't use it.
- **`src-tauri/Cargo.lock` is gitignored** intentionally.
- **Vite build includes a `stripCrossorigin` plugin** in `vite.config.ts`. Tauri serves assets via a custom protocol without CORS headers; the `crossorigin` attribute on built `<script>` and `<link>` tags breaks WebView2 on Windows. The plugin strips it post-build.
- **Theme is applied BEFORE React paints** in `src/main.tsx` to avoid a flash. If you change the list of valid theme ids, update both `src/main.tsx` and `src/lib/themes.ts`. Theme state itself lives in `useRunTSStore` (single source of truth — `useTheme` is just a selector wrapper); `setTheme` updates `data-theme`, `localStorage`, and the store in one action.
- **Palettes are CSS-custom-property-driven** — `src/lib/palettes.ts` defines the color values, `src/lib/cm-themes.ts` wires them into CM6 via CSS class names (`.cm-hl-*` in `global.css`), and `src/styles/tokens.css` maps them to `[data-theme="…"]` selectors on `<html>`.

## Frontend layout

```
src/
  main.tsx            # React entry; restores theme pre-paint
  Root.tsx            # Splash-removal wrapper
  App.tsx             # Thin shell that composes AppShell
  components/         # UI components (each has .tsx + .module.css)
    AppShell          # Main layout: sidebar + editor stack + console, resize splitters
    TitleBar          # Header with run button, theme picker, sidebar toggle
    EditorPane        # CodeMirror 6 editor (TypeScript mode)
    TranspiledView    # Read-only CodeMirror 6 showing transpiled JS output
    ConsolePane       # Log output display
    SnippetsSidebar   # Categorized snippet browser with search
    StatusBar         # Bottom bar with cursor position and run info
    ThemePicker       # Theme dropdown selector
  hooks/
    useTheme          # Thin wrapper over store theme
    useRunner         # runNow() + useAutoRun() — imports from dead app-store.ts
    useDebouncedEffect # Tiny debounce helper
  lib/
    store.ts          # useRunTSStore — the zustand store actually used by all components
    ts-runner.ts      # Main-thread facade; owns the Worker, multiplexes runs by id
    worker-protocol.ts # Shared types for Worker message protocol
    themes.ts         # Theme id whitelist + metadata (mirror in main.tsx)
    cm-themes.ts      # CodeMirror 6 theme extension builder (CSS-class-based highlighting)
    palettes.ts       # Color palette definitions for all 6 themes
    utils.ts          # Small utilities (shortId, clamp, formatDuration, isTauri)
  workers/
    ts-runner.worker.ts # esbuild-wasm transpile + new Function() eval
  store/
    app-store.ts      # Dead code — useAppStore (old zustand store with persist middleware)
  data/
    snippets.ts       # Curated learning snippets (imported only by dead app-store.ts)
  styles/
    tokens.css        # [data-theme="…"] CSS custom property definitions
    global.css        # Reset, typography, focus rings, CM6 .cm-hl-* syntax classes
    index.css         # Entry that imports tokens.css + global.css
  assets/             # hero.png, react.svg, vite.svg (static assets)
```

## Footguns

- **Two zustand stores exist; only one is wired up.** The live app uses `useRunTSStore` from `src/lib/store.ts`. `src/store/app-store.ts` (`useAppStore`) and `src/hooks/useRunner.ts` are **dead code** — nothing imports them. Don't add new state to `app-store.ts`; it won't reach the UI. If you refactor, consolidate to one store.
- **Auto-run is a 600ms debounce in `src/components/AppShell.tsx`** via `useDebouncedEffect([code], 600)`. Editing elsewhere won't auto-run — the debounce lives in the shell, not in a hook.
- **Run counter gates stale callbacks** in `lib/store.ts` and `lib/ts-runner.ts` via a module-level `runCounter` and per-run `id`. If you add a new run surface, reuse the same `runId` + counter pattern or risk logs from old runs bleeding in.
- **Two snippet sources exist** (`src/lib/store.ts` has `sampleSnippets`, `src/data/snippets.ts` has `snippets`). The sidebar uses the one from `src/lib/store.ts` via `getSnippetsByCategory()`. The other is imported only by the dead `app-store.ts`.
- **Vite production target is `es2022`, but TS is `es2023`.** Don't expect Vite to downlevel syntax newer than ES2022.
- **CodeMirror 6 themes use CSS classes, not inline colors.** The `cm-themes.ts` `HighlightStyle` maps Lezer tags to `.cm-hl-*` classes. Actual colors live in `global.css` and inherit from CSS custom properties set by `data-theme`. If you add a new theme, you need to add tokens in `tokens.css` AND a palette in `palettes.ts`.
- **Only Ctrl+Enter is wired as a global shortcut** (in `AppShell.tsx`). The README lists other shortcuts (auto-run toggle, transpiled toggle, sidebar, theme cycle, clear console, format) but they are not implemented in the current code.

## Tauri desktop notes

- Window: 1280×800, min 900×600, centered, decorated. Edit `src-tauri/tauri.conf.json` `app.windows[0]`.
- Bundle targets: `nsis` + `msi` (Windows). Category: `DeveloperTool`.
- Code signing: set `TAURI_SIGNING_PRIVATE_KEY` env var and add `bundle.windows.certificateThumbprint` in `tauri.conf.json`.
- Rust entry: `src-tauri/src/main.rs` calls `runts_lib::run()` from `lib.rs`. The Tauri builder only wires `dialog`, `fs`, `store` plugins and opens devtools in debug builds — no custom commands.
- Devtools open automatically in debug builds (`#[cfg(debug_assertions)]` in `lib.rs`).

## Regenerating icons

`scripts/generate-icons.mjs` is a zero-dep Node script that rasterizes the logo gradient and emits PNG/ICO files into `src-tauri/icons/`. Run with plain `node scripts/generate-icons.mjs`. The `.icns` output is intentionally a 0-byte stub.
