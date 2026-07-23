import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorState, Compartment } from '@codemirror/state'
import { EditorView, lineNumbers, keymap, highlightActiveLine, highlightActiveLineGutter, drawSelection } from '@codemirror/view'
import { defaultKeymap, history, indentMore, indentLess } from '@codemirror/commands'
import { bracketMatching, indentOnInput, indentUnit } from '@codemirror/language'
import { autocompletion, closeBrackets, acceptCompletion } from '@codemirror/autocomplete'
import { javascript } from '@codemirror/lang-javascript'
import { getCmTheme } from '../lib/cm-themes.ts'
import { useRunTSStore } from '../lib/store.ts'
import styles from './EditorPane.module.css'

interface EditorPaneProps {
  theme: string
}

export function EditorPane({ theme }: EditorPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const isExternalWrite = useRef(false)
  const themeCompartment = useRef(new Compartment())
  const langCompartment = useRef(new Compartment())

  const setCode = useRunTSStore((s) => s.setCode)
  const setCursorPosition = useRunTSStore((s) => s.setCursorPosition)

  const [fontsReady, setFontsReady] = useState(false)

  // Wait for webfonts to finish loading before creating the editor.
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

  // Stable base extensions — created once, never recreated.
  const baseExtensions = useMemo(
    () => [
      lineNumbers(),
      EditorView.lineWrapping,
      drawSelection(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      bracketMatching(),
      closeBrackets(),
      autocompletion(),
      indentOnInput(),
      history(),
      EditorState.tabSize.of(2),
      indentUnit.of('  '),
      keymap.of(defaultKeymap),
      keymap.of([{
        key: 'Tab',
        run: (view) => acceptCompletion(view) || indentMore(view),
        shift: indentLess,
      }]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !isExternalWrite.current) {
          setCode(update.state.doc.toString())
        }
        if (update.selectionSet && !isExternalWrite.current) {
          const pos = update.state.selection.main.head
          const line = update.state.doc.lineAt(pos)
          setCursorPosition(line.number, pos - line.from + 1)
        }
        isExternalWrite.current = false
      }),
    ],
    [setCode, setCursorPosition],
  )

  // Mount editor once fonts are ready.
  useEffect(() => {
    if (!fontsReady || !containerRef.current) return

    const initialCode = useRunTSStore.getState().code
    const initialTheme = useRunTSStore.getState().theme

    let view: EditorView
    try {
      view = new EditorView({
        state: EditorState.create({
          doc: initialCode,
          extensions: [
            ...baseExtensions,
            langCompartment.current.of(javascript({ typescript: true, jsx: true })),
            themeCompartment.current.of(getCmTheme(initialTheme)),
          ],
        }),
        parent: containerRef.current,
      })
    } catch (err) {
      console.error('[EditorPane] Failed to create editor:', err)
      return
    }

    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
  }, [fontsReady, baseExtensions])

  const storeCode = useRunTSStore((s) => s.code)

  // Sync external code changes (snippet selection, run reset) into the editor.
  useEffect(() => {
    const view = viewRef.current
    if (!view) return

    const currentCode = view.state.doc.toString()
    if (currentCode === storeCode) return

    isExternalWrite.current = true
    view.dispatch({
      changes: { from: 0, to: currentCode.length, insert: storeCode },
      selection: { anchor: 0 },
      effects: EditorView.scrollIntoView(0),
    })
  }, [storeCode])

  // Reconfigure theme compartment on theme change.
  useEffect(() => {
    if (!viewRef.current) return
    viewRef.current.dispatch({
      effects: themeCompartment.current.reconfigure(getCmTheme(theme)),
    })
  }, [theme])

  return (
    <div className={styles.editorPane}>
      <div className={styles.tabs}>
        <button type="button" className={`${styles.tab} ${styles.tabActive}`}>
          <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M3 3h18v18H3V3zm14.5 13.5v-3h-9v3h9zm0-6v-3h-12v3h12z" />
          </svg>
          <span className={styles.tabName}>main.ts</span>
        </button>
      </div>
      <div className={styles.container} ref={containerRef} />
    </div>
  )
}
