import { useRunTSStore } from '../lib/store.ts'
import { useTheme } from '../hooks/useTheme.ts'
import styles from './StatusBar.module.css'

export function StatusBar() {
  const { cursorLine, cursorColumn, lastRunAt, lastRunDurationMs, errorCount } = useRunTSStore()
  const { theme } = useTheme()

  const formattedDuration =
    lastRunDurationMs != null ? `${lastRunDurationMs}ms` : '—'

  const formattedTime =
    lastRunAt != null
      ? new Intl.DateTimeFormat(undefined, {
          hour: 'numeric',
          minute: '2-digit',
          second: '2-digit',
        }).format(new Date(lastRunAt))
      : '—'

  return (
    <footer className={styles.statusBar}>
      <div className={styles.left}>
        <span className={styles.item}>
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 19l7-7 3 3-7 7-3-3z" />
            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
            <path d="M2 2l7.586 7.586" />
            <circle cx="11" cy="11" r="2" />
          </svg>
          <span>
            Ln {cursorLine}, Col {cursorColumn}
          </span>
        </span>
        <span className={styles.item}>
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>Last run: {formattedTime}</span>
        </span>
      </div>

      <div className={styles.right}>
        <span className={`${styles.item} ${errorCount > 0 ? styles.error : styles.success}`}>
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {errorCount > 0 ? (
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            ) : (
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            )}
            {errorCount > 0 && <line x1="12" y1="9" x2="12" y2="13" />}
            {errorCount > 0 && <line x1="12" y1="17" x2="12.01" y2="17" />}
          </svg>
          <span>{errorCount > 0 ? `${errorCount} error${errorCount === 1 ? '' : 's'}` : 'No errors'}</span>
        </span>
        <span className={styles.item}>
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>{formattedDuration}</span>
        </span>
        <span className={`${styles.item} ${styles.accent}`}>
          <span>Theme: {theme}</span>
        </span>
      </div>
    </footer>
  )
}
