import { useEffect, useRef, useState } from 'react'
import type { ThemeMeta } from '../lib/themes.ts'
import styles from './ThemePicker.module.css'

interface ThemePickerProps {
  theme: string
  onChange: (id: string) => void
  options: ThemeMeta[]
}

export function ThemePicker({ theme, onChange, options }: ThemePickerProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const activeTheme = options.find((t) => t.id === theme) ?? options[0]

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    if (open) {
      document.addEventListener('mousedown', handleClick)
      document.addEventListener('keydown', handleKey)
    }
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div className={styles.picker} ref={containerRef}>
      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.open : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select theme"
      >
        <span className={styles.swatches}>
          {activeTheme.swatches.slice(0, 3).map((color) => (
            <span key={color} className={styles.swatch} style={{ backgroundColor: color }} aria-hidden="true" />
          ))}
        </span>
        <span className={styles.triggerLabel}>{activeTheme.label}</span>
        <svg className={styles.chevron} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className={styles.popover} role="listbox" aria-label="Themes">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={option.id === theme}
              className={`${styles.option} ${option.id === theme ? styles.optionActive : ''}`}
              onClick={() => {
                onChange(option.id)
                setOpen(false)
              }}
            >
              <span className={styles.optionSwatches}>
                {option.swatches.slice(0, 3).map((color) => (
                  <span key={color} className={styles.optionSwatch} style={{ backgroundColor: color }} aria-hidden="true" />
                ))}
              </span>
              <span className={styles.optionInfo}>
                <span className={styles.optionLabel}>{option.label}</span>
                <span className={styles.optionDescription}>{option.description}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
