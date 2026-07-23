import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorState, Compartment } from '@codemirror/state'
import { EditorView, lineNumbers, keymap } from '@codemirror/view'
import { defaultKeymap, history } from '@codemirror/commands'

import { javascript } from '@codemirror/lang-javascript'
import { getCmTheme } from '../lib/cm-themes.ts'
import { useRunTSStore } from '../lib/store.ts'
import styles from './TranspiledView.module.css'

interface TranspiledViewProps {
  theme: string
  visible: boolean
  onToggle: () => void
}

export function TranspiledView({ theme, visible, onToggle }: TranspiledViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const themeCompartment = useRef(new Compartment())

  const transpiledCode = useRunTSStore((s) => s.transpiledCode)

  const [fontsReady, setFontsReady] = useState(false)

  // Wait for webfonts before creating the editor.
  // Include a timeout fallback: in some environments (e.g. Tauri webview)
  // fonts.ready may never resolve, which would permanently block editor mount.
  useEffect(() => {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      const timeout = setTimeout(() => setFontsReady(true), 3000)
      document.fonts.ready
        .then(() => setFontsReady(true))
        .catch(() => setFontsReady(true))
        .finally(() => clearTimeout(timeout))
    } else {
      setFontsReady(true)
    }
  }, [])

  // Stable base extensions.
  const baseExtensions = useMemo(
    () => [
      lineNumbers(),
      EditorView.lineWrapping,
      EditorState.readOnly.of(true),
      history(),
      keymap.of([...defaultKeymap]),
    ],
    [],
  )

  // Mount editor once fonts are ready.
  useEffect(() => {
    if (!fontsReady || !containerRef.current) return

    const initialTheme = useRunTSStore.getState().theme

    let view: EditorView
    try {
      view = new EditorView({
        state: EditorState.create({
          doc: useRunTSStore.getState().transpiledCode,
          extensions: [
            ...baseExtensions,
            // Plain JS — no TypeScript, no JSX for transmiled output
            javascript({ typescript: false, jsx: false }),
            themeCompartment.current.of(getCmTheme(initialTheme)),
          ],
        }),
        parent: containerRef.current,
      })
    } catch (err) {
      console.error('[TranspiledView] Failed to create editor:', err)
      return
    }

    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
  }, [fontsReady, baseExtensions])

  // Sync transpiled code from the store into the read-only editor.
  useEffect(() => {
    const view = viewRef.current
    if (!view) return

    const currentCode = view.state.doc.toString()
    if (currentCode === useRunTSStore.getState().transpiledCode) return

    view.dispatch({
      changes: { from: 0, to: currentCode.length, insert: useRunTSStore.getState().transpiledCode },
    })
  }, [transpiledCode])

  // Reconfigure theme on change.
  useEffect(() => {
    if (!viewRef.current) return
    viewRef.current.dispatch({
      effects: themeCompartment.current.reconfigure(getCmTheme(theme)),
    })
  }, [theme])

  if (!visible) return null

  return (
    <div className={styles.transpiledView}>
      <div className={styles.header}>
        <span className={styles.title}>
          <svg className={styles.icon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6-1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" />
          </svg>
          Transpiled JavaScript
        </span>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.actionButton}
            onClick={onToggle}
            aria-label="Hide transpiled view"
            title="Hide transpiled view"
          >
            <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
      <div className={styles.container} ref={containerRef} />
    </div>
  )
}
