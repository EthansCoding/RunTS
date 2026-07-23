import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Strip the `crossorigin` attribute from built HTML tags.
 * Tauri serves assets via a custom protocol that does not send CORS headers.
 * WebView2 on Windows blocks <script type="module" crossorigin> and
 * <link rel="stylesheet" crossorigin> when the server lacks CORS headers,
 * which prevents the main bundle and CSS from loading in the exe.
 */
function stripCrossorigin() {
  return {
    name: 'strip-crossorigin',
    enforce: 'post' as const,
    transformIndexHtml(html: string) {
      return html.replace(/\s+crossorigin(?:="[^"]*")?/g, '')
    },
  }
}

// Tauri-friendly Vite config:
//  - Fixed port 1420 (matches tauri.conf.json devUrl)
//  - Strict port so Tauri always finds the dev server
//  - HMR over the same port for clean dev tunnels
//  - WASM + top-level await support for esbuild-wasm
//  - CodeMirror 6 packages excluded from optimizeDeps to prevent
//    silent instanceof failures from duplicate instances.
export default defineConfig({
  plugins: [react(), stripCrossorigin()],

  // Tauri expects a fixed port; fail if it can't be used
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: 'localhost',
    hmr: {
      port: 1420,
    },
    watch: {
      // Avoid watching the Rust source tree (Tauri handles it separately)
      ignored: ['**/src-tauri/**'],
    },
  },

  // Production build: predictable filenames + assets under assets/
  build: {
    target: 'es2022',
    minify: 'esbuild',
    sourcemap: false,
    chunkSizeWarningLimit: 1024,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Split CM6 and esbuild-wasm into dedicated chunks for better caching
          if (id.includes('@codemirror') || id.includes('@lezer')) return 'cm6'
          if (id.includes('esbuild-wasm')) return 'esbuild'
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'react'
          return null
        },
      },
    },
  },

  // CodeMirror 6 packages excluded from optimizeDeps to prevent
  // silent instanceof failures from duplicate instances.
  optimizeDeps: {
    exclude: ['codemirror', '@codemirror/state', '@codemirror/view', '@codemirror/commands', '@codemirror/language', '@codemirror/lang-javascript', '@codemirror/autocomplete', '@codemirror/lint', '@codemirror/search', '@lezer/common', '@lezer/highlight', '@lezer/lr'],
  },

  worker: {
    format: 'es',
  },
})
