# AGENTS.md — RunTS

RunTS is a desktop TypeScript playground: Monaco editor + React 19 UI, with user code compiled by **esbuild-wasm** and evaluated in a dedicated **Web Worker** (not the page), all wrapped in a **Tauri 2** native shell. The Rust backend is intentionally minimal — it just opens the window and registers `dialog` / `fs` / `store` plugins. All sandboxing lives in the frontend.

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
- **`esbuild-wasm` is excluded from `optimizeDeps`** because it uses top-level await. The WASM binary is served from `public/esbuild.wasm` and loaded at `/esbuild.wasm` inside the worker (`src/workers/ts-runner.worker.ts`). If you move it, update the `wasmURL` there.
- **Monaco is loaded via Vite's `?worker` import syntax** in `src/lib/monaco-setup.ts` (editor + ts workers). Don't change the worker URL pattern — Monaco's language services won't initialize otherwise.
- **Tauri CSP** (`src-tauri/tauri.conf.json`) whitelists `wasm-unsafe-eval`, `worker-src 'self' blob:`, and `connect-src 'self' ipc: http://ipc.localhost`. esbuild-wasm needs `wasm-unsafe-eval`; the TS worker needs `worker-src blob:`.
- **Tauri fs scope** (`src-tauri/capabilities/default.json`) is restricted to `$APPDATA/**`, `$APPCONFIG/**`, `$DOCUMENT/**`, `$DESKTOP/**`, `$HOME/**`. Don't expect cross-filesystem reads.
- **`src-tauri/icons/icon.icns` is a 0-byte placeholder** by design. Real macOS icons must be regenerated with `tauri icon` after cloning. Windows builds don't use it.
- **`src-tauri/Cargo.lock` is gitignored** intentionally.
- **Theme is applied BEFORE React paints** in `src/main.tsx` to avoid a flash. If you change the list of valid theme ids, update both `src/main.tsx` and `src/lib/themes.ts`. Theme state itself lives in `useRunTSStore` (single source of truth — `useTheme` is just a selector wrapper); `setTheme` updates `data-theme`, `localStorage`, and the store in one action.

## Frontend layout

```
src/
  main.tsx           # React entry; restores theme pre-paint
  Root.tsx           # Splash-removal wrapper
  App.tsx            # Thin shell that composes AppShell
  components/        # TitleBar, AppShell, EditorPane, TranspiledView, ConsolePane, SnippetsSidebar, StatusBar, ThemePicker
  hooks/             # useTheme (thin wrapper over store theme), useRunner, useDebouncedEffect
  lib/
    store.ts         # useRunTSStore — the zustand store actually used by all components (code, logs, theme, runner state)
    ts-runner.ts     # Main-thread facade; owns the Worker, multiplexes runs by id
    worker-protocol.ts
    themes.ts        # Theme id whitelist (mirror in main.tsx)
    monaco-setup.ts  # Monaco workers via ?worker; TS language defaults, theme registration, baseEditorOptions(), whenFontsReady()
    monaco-themes.ts # Monaco theme definitions (inherit: true over vs/vs-dark + palette rules, incl. semantic token types)
  workers/ts-runner.worker.ts   # esbuild-wasm transpile + new Function() eval
  store/             # See "Footguns" — currently dead code
  data/snippets.ts   # Curated learning snippets (single source of truth)
  styles/            # tokens.css (theme vars), layout.css, global.css
```

## Footguns

- **Two zustand stores exist; only one is wired up.** The live app uses `useRunTSStore` from `src/lib/store.ts`. `src/store/app-store.ts` (`useAppStore`) and `src/hooks/useRunner.ts` are **dead code** — nothing imports them. Don't add new state to `app-store.ts`; it won't reach the UI. If you refactor, consolidate to one store.
- **Auto-run is a 600ms debounce in `src/components/AppShell.tsx`** via `useDebouncedEffect([code], 600)`. Editing elsewhere won't auto-run — the debounce lives in the shell, not in a hook.
- **Run counter gates stale callbacks** in `lib/store.ts` and `lib/ts-runner.ts` via a module-level `runCounter` and per-run `id`. If you add a new run surface, reuse the same `runId` + counter pattern or risk logs from old runs bleeding in.
- **Two snack sources exist** (`src/lib/store.ts` has `sampleSnippets`, `src/data/snippets.ts` has `snippets`). The sidebar uses the one from `src/lib/store.ts` via `getSnippetsByCategory()`. The other is imported by the dead `app-store.ts`.
- **Vite production target is `es2022`, but TS is `es2023`.** Don't expect Vite to downlevel syntax newer than ES2022.

## Tauri desktop notes

- Window: 1280×800, min 900×600, centered, decorated. Edit `src-tauri/tauri.conf.json` `app.windows[0]`.
- Bundle targets: `nsis` + `msi` (Windows). Category: `DeveloperTool`.
- Code signing: set `TAURI_SIGNING_PRIVATE_KEY` env var and add `bundle.windows.certificateThumbprint` in `tauri.conf.json`.
- Rust entry: `src-tauri/src/main.rs` calls `runts_lib::run()` from `lib.rs`. The Tauri builder only wires `dialog`, `fs`, `store` plugins and opens devtools in debug builds — no custom commands.
- Devtools open automatically in debug builds (`#[cfg(debug_assertions)]` in `lib.rs`).

## Regenerating icons

`scripts/generate-icons.mjs` is a zero-dep Node script that rasterizes the logo gradient and emits PNG/ICO files into `src-tauri/icons/`. Run with plain `node scripts/generate-icons.mjs`. The `.icns` output is intentionally a 0-byte stub.
