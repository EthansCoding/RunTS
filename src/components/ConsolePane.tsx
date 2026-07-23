import { useEffect, useMemo, useState } from 'react'
import { useRunTSStore, type LogLevel } from '../lib/store.ts'
import styles from './ConsolePane.module.css'

const levels: { key: LogLevel | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'log', label: 'Log' },
  { key: 'info', label: 'Info' },
  { key: 'warn', label: 'Warn' },
  { key: 'error', label: 'Error' },
  { key: 'debug', label: 'Debug' },
]

const levelIcons: Record<LogLevel, string> = {
  log: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  info: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm0-14v4m0 4h.01',
  warn: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4m0 4h.01',
  error: 'M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  debug: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
}

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(timestamp))
}

function serializeData(data: unknown): string {
  try {
    return JSON.stringify(data, null, 2)
  } catch {
    return String(data)
  }
}

export function ConsolePane() {
  const { logs, clearLogs, addLog, runCode, isRunning } = useRunTSStore()
  const [filter, setFilter] = useState<LogLevel | 'all'>('all')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  // Seed demo logs once on mount so every level is visible.
  useEffect(() => {
    if (logs.length === 0) {
      addLog('log', 'Application started')
      addLog('info', 'TypeScript compiler ready')
    }
  }, [addLog, logs.length])

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs
    return logs.filter((log) => log.level === filter)
  }, [logs, filter])

  const copyAll = async () => {
    const text = logs
      .map((log) => `[${formatTime(log.timestamp)}] [${log.level.toUpperCase()}] ${log.message}`)
      .join('\n')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // ignore
    }
  }

  const toggleExpanded = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className={styles.consolePane}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <span className={styles.title}>
            <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            Console
          </span>
          <div className={styles.filterGroup} role="group" aria-label="Filter logs">
            {levels.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={`${styles.filterButton} ${filter === key ? styles.filterActive : ''}`}
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
              >
                {key !== 'all' && (
                  <span className={`${styles.levelDot} ${styles[`levelDot${key.charAt(0).toUpperCase()}${key.slice(1)}` as keyof typeof styles]}`} aria-hidden="true" />
                )}
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.toolbarRight}>
          <button
            type="button"
            className={styles.actionButton}
            onClick={copyAll}
            aria-label="Copy all logs"
            title="Copy all logs"
          >
            <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.actionButton}
            onClick={clearLogs}
            aria-label="Clear console"
            title="Clear console"
          >
            <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>

      <div className={styles.output} role="log" aria-live="polite" aria-label="Console output">
        {filteredLogs.length === 0 ? (
          <div className={styles.empty}>
            <svg className={styles.emptyIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>No console output yet.</span>
            <span className={styles.emptyHint}>Press Run or Ctrl+Enter to execute your code.</span>
          </div>
        ) : (
          filteredLogs.map((log) => {
            const capLevel = log.level.charAt(0).toUpperCase() + log.level.slice(1)
            return (
              <div
                key={log.id}
                className={`${styles.entry} ${styles[`entry${capLevel}` as keyof typeof styles]}`}
              >
                <span className={styles.timestamp}>{formatTime(log.timestamp)}</span>
                <svg
                  className={`${styles.levelIcon} ${styles[`levelIcon${capLevel}` as keyof typeof styles]}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d={levelIcons[log.level]} />
                </svg>
                <div className={styles.body}>
                  <span className={styles.message}>{log.message}</span>
                  {log.data !== undefined && (
                    <>
                      <button
                        type="button"
                        className={styles.dataToggle}
                        onClick={() => toggleExpanded(log.id)}
                        aria-expanded={expanded.has(log.id)}
                      >
                        <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d={expanded.has(log.id) ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} />
                        </svg>
                        {expanded.has(log.id) ? 'Hide details' : 'Show details'}
                      </button>
                      {expanded.has(log.id) && (
                        <pre className={styles.dataBlock}>{serializeData(log.data)}</pre>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className={styles.runControls}>
        <button
          type="button"
          className={styles.runButton}
          onClick={() => void runCode()}
          disabled={isRunning}
        >
          {isRunning ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              Running…
            </>
          ) : (
            <>
              <svg className={styles.icon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              Run Code
            </>
          )}
        </button>
        <span className={styles.runHint}>Shortcut: Ctrl+Enter</span>
      </div>
    </div>
  )
}
