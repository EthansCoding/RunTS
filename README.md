# RunTS

> A professional **TypeScript playground** for learning — live compile, run, and explore.
> Built with Tauri 2 (native Windows on ARM), React, and Monaco.

RunTS gives you a fast, beautiful scratchpad for writing TypeScript. Type code on the left; the app transpiles it with `esbuild-wasm`, runs it in a sandboxed Web Worker, and streams console output on the right. Switch between six hand-tuned themes. Auto-runs on idle so you see results as you type.

![themes](https://img.shields.io/badge/themes-6-c678dd) ![platform](https://img.shields.io/badge/platform-Windows%20ARM64-44d39a) ![runtime](https://img.shields.io/badge/runtime-Tauri%202-61afef)

---

## Highlights

- **Live compile + run** — esbuild-wasm transpiles your code, a Web Worker evaluates it, and the console updates as you type (debounced).
- **TS-to-JS view** — see exactly what TypeScript compiled down to, side by side.
- **Six themes** — One Dark, GitHub Light, Dracula, Nord, Solarized, Monokai. App chrome and editor theme always match.
- **Sandboxed execution** — user code runs in a dedicated Web Worker, not the page itself, so it cannot touch the host.
- **Snippets library** — curated learning examples (basics, generics, async, algorithms, …) with search and categories.
- **Tiny binary** — Tauri 2 + WebView2 ships a ~10 MB `.exe` (vs ~150 MB for Electron). Native ARM64.
- **Persistent state** — your code, theme, and layout are saved across launches.

---

## Quick start (development)

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:1420`. Hot reload is enabled for the React frontend.

> Note: `npm run dev` runs the web app only. To run inside the Tauri shell with the native window, see the Tauri section below.

---

## Building the Windows ARM64 `.exe`

RunTS is built with [Tauri 2](https://tauri.app/). The final Windows executable is optimized for **Windows on ARM (aarch64-pc-windows-msvc)**.

### Prerequisites (on a Windows ARM machine)

1. **Node.js 18+** — https://nodejs.org/
2. **Rust toolchain** — install via [rustup](https://rustup.rs/), then add the ARM64 target:
   ```powershell
   rustup target add aarch64-pc-windows-msvc
   ```
3. **Visual Studio Build Tools 2022** with the **"Desktop development with C++"** workload, including the **ARM64** individual component. (Required to link the Rust binary for ARM64.)
4. **WebView2 Runtime** — preinstalled on Windows 11. On older systems, install the Evergreen runtime from Microsoft.

### Build commands

```bash
# Install JS dependencies
npm install

# Build the .exe + MSI + NSIS installer for Windows ARM64
npm run build:tauri:arm
```

This runs `tauri build --target aarch64-pc-windows-msvc`. The output lands in:

- `src-tauri/target/aarch64-pc-windows-msvc/release/runts.exe` — the standalone binary
- `src-tauri/target/aarch64-pc-windows-msvc/release/bundle/msi/RunTS_1.0.0_arm64_en-US.msi` — MSI installer
- `src-tauri/target/aarch64-pc-windows-msvc/release/bundle/nsis/RunTS_1.0.0_arm64-setup.exe` — NSIS installer

### Build for x64 Windows as well (optional)

```bash
rustup target add x86_64-pc-windows-msvc
npm run build:tauri
```

The same code targets both architectures; just run the appropriate command.

### Code signing (optional, for distribution)

To sign the `.exe` and avoid SmartScreen warnings, set the `TAURI_SIGNING_PRIVATE_KEY` environment variable and add your certificate thumbprint to `src-tauri/tauri.conf.json` under `bundle.windows.certificateThumbprint`. See the [Tauri signing docs](https://tauri.app/distribute/sign/windows/).

---

## How the runtime works

```
+----------------+     postMessage     +-------------------+
|  React +       |  ----------------->  |  Web Worker       |
|  Monaco        |   (TS source)        |  (sandbox)        |
|  (main thread) |                      |                   |
|                |  <-----------------  |  esbuild-wasm     |
|  - editor      |    (events)          |   - transform()   |
|  - console     |                      |  new Function()   |
|  - theme       |                      |   - eval JS       |
+----------------+                      +-------------------+
```

1. You type code in the Monaco editor.
2. On idle (or when you press **Run**), the main thread posts the source to a dedicated Web Worker.
3. The Worker dynamically imports `esbuild-wasm` and transpiles TypeScript → JavaScript (target: ES2020, IIFE format with inline source maps).
4. The Worker patches `console` methods, then `new Function(transpiledJs)()` to evaluate. `console.log`/`.info`/`.warn`/`.error`/`.debug` calls are serialized and streamed back to the main thread.
5. The main thread renders each log entry in the console pane with timestamp, level, and expandable object bodies.
6. The transpiled JS is also rendered in the **TS-to-JS** view so you can see how TS compiles.

Because execution happens in a separate Worker, user code cannot read the DOM, cookies, or `localStorage` of the host page.

---

## Project structure

```
RunTS/
├── index.html                      # Pre-mount splash + Vite entry
├── package.json                    # Frontend deps + scripts
├── vite.config.ts                  # Vite + Tauri-friendly config
├── tsconfig.app.json               # TS config (ES2023, strict)
│
├── src/
│   ├── main.tsx                    # React entry
│   ├── App.tsx                     # App shell (composed from components/*)
│   ├── Root.tsx                    # Splash-removal wrapper
│   │
│   ├── components/                 # UI components (TitleBar, EditorPane, …)
│   │   ├── TitleBar.tsx
│   │   ├── ThemePicker.tsx
│   │   ├── StatusBar.tsx
│   │   └── …
│   │
│   ├── workers/
│   │   └── ts-runner.worker.ts     # Sandbox worker (esbuild + eval)
│   │
│   ├── lib/
│   │   ├── ts-runner.ts            # Main-thread worker facade
│   │   ├── worker-protocol.ts      # Shared worker message types
│   │   ├── themes.ts               # Theme metadata (labels, swatches)
│   │   └── monaco-themes.ts        # Monaco theme definitions
│   │
│   ├── hooks/
│   │   ├── useTheme.ts             # Applies data-theme to <html>
│   │   ├── useRunner.ts            # runNow() + useAutoRun()
│   │   └── useDebouncedEffect.ts   # Tiny debounce helper
│   │
│   ├── store/
│   │   └── app-store.ts            # zustand store (code, theme, logs, …)
│   │
│   ├── data/
│   │   └── snippets.ts             # Curated learning snippets
│   │
│   └── styles/
│       ├── tokens.css              # [data-theme="…"] color variables
│       ├── global.css              # Reset, typography, focus rings
│       ├── layout.css              # Three-pane grid + splitters
│       └── index.css               # Entry that imports the three above
│
├── src-tauri/                      # Tauri (Rust) backend
│   ├── Cargo.toml
│   ├── build.rs
│   ├── tauri.conf.json             # Window, bundle, security config
│   ├── capabilities/
│   │   └── default.json            # Tauri 2 permission scopes
│   ├── icons/                      # Generated icon set
│   └── src/
│       ├── main.rs                 # Binary entry
│       └── lib.rs                  # Tauri builder + plugins
│
├── public/
│   └── esbuild.wasm                # Bundled esbuild WebAssembly
│
└── scripts/
    └── generate-icons.mjs          # Regenerates the icon set
```

---

## Keyboard shortcuts

| Action              | Shortcut          |
|---------------------|-------------------|
| Run code            | `Ctrl/Cmd + Enter`|
| Auto-run toggle     | `Ctrl/Cmd + .`    |
| Toggle transpiled   | `Ctrl/Cmd + I`    |
| Toggle sidebar      | `Ctrl/Cmd + B`    |
| Cycle theme         | `Ctrl/Cmd + T`    |
| Clear console       | `Ctrl/Cmd + K`    |
| Format code         | `Shift + Alt + F` |

*(Shortcuts are wired in the TitleBar — extend as needed.)*

---

## Tech stack

- **Tauri 2** — native, tiny desktop shell (Rust)
- **React 19** — UI
- **Vite 8** — dev server + bundler
- **TypeScript 6** — strict mode
- **Monaco Editor 0.52** — VS Code's editor
- **esbuild-wasm 0.25** — in-browser TS transpilation
- **zustand 5** — minimal global state
- **CSS Modules + custom properties** — theming without runtime cost

---

## License

MIT.
