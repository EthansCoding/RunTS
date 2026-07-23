import { useRunTSStore } from '../lib/store.ts'
import { useTheme } from '../hooks/useTheme.ts'
import { ThemePicker } from './ThemePicker.tsx'
import styles from './TitleBar.module.css'

export function TitleBar() {
  const { theme, setTheme, availableThemes } = useTheme()
  const { runCode, isRunning, toggleSidebar } = useRunTSStore()

  return (
    <header className={styles.titleBar}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.iconButton}
          onClick={toggleSidebar}
          aria-label="Toggle snippets sidebar"
          title="Toggle snippets sidebar"
        >
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>

        <div className={styles.logo} aria-hidden="true">TS</div>
        <div>
          <span className={styles.appName}>RunTS</span>
          <span className={styles.tagline}>Desktop TypeScript Playground</span>
        </div>
      </div>

      <div className={styles.center}>
        <button
          type="button"
          className={styles.runButton}
          onClick={() => void runCode()}
          disabled={isRunning}
          aria-label="Run code"
          title="Run code (Ctrl+Enter)"
        >
          {isRunning ? (
            <span className={styles.spinner} aria-hidden="true" />
          ) : (
            <svg className={styles.icon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
          <span>Run</span>
          <span className={styles.shortcutHint}>Ctrl+Enter</span>
        </button>
      </div>

      <div className={styles.right}>
        <ThemePicker theme={theme} onChange={setTheme} options={availableThemes} />

        <button
          type="button"
          className={styles.iconButton}
          aria-label="Snippet library"
          title="Snippet library"
          onClick={toggleSidebar}
        >
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </button>

        <button
          type="button"
          className={styles.menuButton}
          aria-label="Settings"
          title="Settings"
        >
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </header>
  )
}
