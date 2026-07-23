import { useCallback, useEffect, useRef, useState } from 'react'
import { useRunTSStore } from '../lib/store.ts'
import { useDebouncedEffect } from '../hooks/useDebouncedEffect.ts'
import { ConsolePane } from './ConsolePane.tsx'
import { EditorPane } from './EditorPane.tsx'
import { SnippetsSidebar } from './SnippetsSidebar.tsx'
import { StatusBar } from './StatusBar.tsx'
import { TitleBar } from './TitleBar.tsx'
import { TranspiledView } from './TranspiledView.tsx'
import styles from './AppShell.module.css'

interface AppShellProps {
  theme: string
}

export function AppShell({ theme }: AppShellProps) {
  const { sidebarCollapsed, toggleSidebar, toggleTranspiledView, transpiledVisible } = useRunTSStore()

  const [sidebarWidth, setSidebarWidth] = useState(240)
  const [rightWidth, setRightWidth] = useState(320)
  const [transpiledHeight, setTranspiledHeight] = useState(200)

  const sidebarRef = useRef<HTMLDivElement>(null)
  const rightRef = useRef<HTMLDivElement>(null)
  const editorRegionRef = useRef<HTMLDivElement>(null)
  const activeResize = useRef<{
    type: 'sidebar' | 'right' | 'transpiled'
    startX: number
    startY: number
    startSize: number
  } | null>(null)

  const startSidebarResize = useCallback(
    (event: React.MouseEvent) => {
      document.body.classList.add('is-resizing')
      activeResize.current = {
        type: 'sidebar',
        startX: event.clientX,
        startY: 0,
        startSize: sidebarWidth,
      }
    },
    [sidebarWidth],
  )

  const startRightResize = useCallback(
    (event: React.MouseEvent) => {
      document.body.classList.add('is-resizing')
      activeResize.current = {
        type: 'right',
        startX: event.clientX,
        startY: 0,
        startSize: rightWidth,
      }
    },
    [rightWidth],
  )

  const startTranspiledResize = useCallback((event: React.MouseEvent) => {
    document.body.classList.add('is-resizing')
    activeResize.current = {
      type: 'transpiled',
      startX: event.clientX,
      startY: event.clientY,
      startSize: transpiledHeight,
    }
  }, [transpiledHeight])

  useEffect(() => {
    function handleMouseMove(event: MouseEvent) {
      const resize = activeResize.current
      if (!resize) return

      if (resize.type === 'sidebar') {
        const delta = event.clientX - resize.startX
        const next = Math.min(320, Math.max(180, resize.startSize + delta))
        setSidebarWidth(next)
      } else if (resize.type === 'right') {
        const delta = event.clientX - resize.startX
        const next = Math.min(480, Math.max(260, resize.startSize - delta))
        setRightWidth(next)
      } else if (resize.type === 'transpiled') {
        const delta = resize.startY - event.clientY
        const containerHeight = editorRegionRef.current?.clientHeight ?? window.innerHeight
        const max = Math.round(containerHeight * 0.55)
        const next = Math.min(max, Math.max(120, resize.startSize + delta))
        setTranspiledHeight(next)
      }
    }

    function handleMouseUp() {
      activeResize.current = null
      document.body.classList.remove('is-resizing')
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [])

  // Global keyboard shortcut: Ctrl+Enter / Cmd+Enter runs code.
  useEffect(() => {
    const { runCode } = useRunTSStore.getState()
    function handleKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault()
        void runCode()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  // Auto-run: debounce code changes by 600ms.
  const code = useRunTSStore((s) => s.code)
  useDebouncedEffect(
    () => {
      void useRunTSStore.getState().runCode()
    },
    [code],
    600,
  )

  return (
    <div className={styles.appShell}>
      <TitleBar />

      <div className={styles.workspace}>
        <div
          ref={sidebarRef}
          className={`${styles.sidebarRegion} ${sidebarCollapsed ? styles.collapsed : ''}`}
          style={sidebarCollapsed ? undefined : { width: sidebarWidth }}
        >
          <SnippetsSidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
        </div>

        <div
          className={`${styles.splitter} ${activeResize.current?.type === 'sidebar' ? styles.active : ''}`}
          onMouseDown={startSidebarResize}
          role="separator"
          aria-label="Resize sidebar"
        />

        <div ref={editorRegionRef} className={styles.editorRegion}>
          <div className={styles.editorStack}>
            <div style={{ flex: 1, minHeight: 120, overflow: 'hidden' }}>
              <EditorPane theme={theme} />
            </div>
            {transpiledVisible && (
              <>
                <div
                  className={`${styles.horizontalSplitter} ${activeResize.current?.type === 'transpiled' ? styles.active : ''}`}
                  onMouseDown={startTranspiledResize}
                  role="separator"
                  aria-label="Resize transpiled view"
                />
                <div className={styles.transpiledWrapper} style={{ height: transpiledHeight }}>
                  <TranspiledView theme={theme} visible={transpiledVisible} onToggle={toggleTranspiledView} />
                </div>
              </>
            )}
          </div>
        </div>

        <div
          className={`${styles.splitter} ${activeResize.current?.type === 'right' ? styles.active : ''}`}
          onMouseDown={startRightResize}
          role="separator"
          aria-label="Resize right panel"
        />

        <div ref={rightRef} className={styles.rightRegion} style={{ width: rightWidth }}>
          <ConsolePane />
        </div>
      </div>

      <StatusBar />
    </div>
  )
}
