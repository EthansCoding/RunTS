import { useMemo, useState } from 'react'
import { getSnippetsByCategory, useRunTSStore } from '../lib/store.ts'
import styles from './SnippetsSidebar.module.css'

interface SnippetsSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function SnippetsSidebar({ collapsed, onToggle }: SnippetsSidebarProps) {
  const [query, setQuery] = useState('')
  const { selectedSnippetId, selectSnippet } = useRunTSStore()

  const categorized = useMemo(() => getSnippetsByCategory(), [])

  const filtered = useMemo(() => {
    if (!query.trim()) return categorized
    const lower = query.toLowerCase()
    const result: Record<string, typeof categorized[string]> = {}
    for (const [category, snippets] of Object.entries(categorized)) {
      const matches = snippets.filter(
        (s) =>
          s.name.toLowerCase().includes(lower) ||
          s.description.toLowerCase().includes(lower) ||
          s.category.toLowerCase().includes(lower)
      )
      if (matches.length) result[category] = matches
    }
    return result
  }, [categorized, query])

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
      <div className={styles.header}>
        {!collapsed && <span className={styles.headerTitle}>Snippets</span>}
        <button
          type="button"
          className={styles.collapseButton}
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {collapsed ? (
              <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" />
            ) : (
              <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />
            )}
          </svg>
        </button>
      </div>

      <div className={styles.search}>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Search snippets..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search snippets"
        />
      </div>

      <div className={styles.content}>
        {Object.keys(filtered).length === 0 && (
          <div className={styles.empty}>No snippets match “{query}”</div>
        )}
        {Object.entries(filtered).map(([category, snippets]) => (
          <div key={category} className={styles.category}>
            <div className={styles.categoryName}>{category}</div>
            <div className={styles.snippetList} role="list">
              {snippets.map((snippet) => (
                <button
                  key={snippet.id}
                  type="button"
                  role="listitem"
                  className={`${styles.snippet} ${selectedSnippetId === snippet.id ? styles.snippetActive : ''}`}
                  onClick={() => selectSnippet(snippet.id)}
                  aria-selected={selectedSnippetId === snippet.id}
                >
                  <span className={styles.snippetName}>{snippet.name}</span>
                  <span className={styles.snippetDescription}>{snippet.description}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  )
}
