import { EditorView } from '@codemirror/view'
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import type { Extension } from '@codemirror/state'
import { palettes } from './palettes.ts'

/**
 * Shared HighlightStyle for all palettes.
 * Uses CSS custom-property references so the actual colors are driven by
 * the `data-theme` attribute on <html> — no reconfiguration needed.
 */
const highlightStyle = HighlightStyle.define([
  { tag: t.keyword, color: 'var(--syntax-keyword)' },
  { tag: [t.string, t.regexp], color: 'var(--syntax-string)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--syntax-comment)' },
  { tag: t.number, color: 'var(--syntax-number)' },
  { tag: t.function(t.variableName), color: 'var(--syntax-function)' },
  { tag: t.typeName, color: 'var(--syntax-type)' },
  { tag: t.variableName, color: 'var(--syntax-variable)' },
  { tag: t.propertyName, color: 'var(--syntax-variable)' },
  { tag: [t.bool, t.null], color: 'var(--syntax-keyword)' },
  { tag: t.operator, color: 'var(--text-primary)' },
  { tag: t.punctuation, color: 'var(--text-primary)' },
  { tag: t.bracket, color: 'var(--text-primary)' },
  { tag: t.attributeName, color: 'var(--syntax-function)' },
  { tag: t.attributeValue, color: 'var(--syntax-string)' },
  { tag: t.tagName, color: 'var(--syntax-keyword)' },
  { tag: t.self, color: 'var(--syntax-keyword)' },
])

/**
 * Build the CM6 EditorView.theme() for a given dark/light mode.
 * All color references use CSS custom properties so they inherit from
 * the current `data-theme` value.
 */
function editorTheme(dark: boolean): Extension {
  return EditorView.theme(
    {
      '&': {
        color: 'var(--text-primary)',
        backgroundColor: 'var(--bg-app)',
        fontFamily: 'var(--font-mono)',
        fontSize: '13px',
      },
      '&.cm-focused': { outline: 'none' },
      '.cm-content': {
        caretColor: 'var(--accent)',
        padding: '8px 0',
      },
      '.cm-scroller': {
        fontFamily: 'var(--font-mono)',
      },
      '.cm-gutters': {
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-muted)',
        borderRight: '1px solid var(--border-subtle)',
      },
      '.cm-activeLine': {
        backgroundColor: 'var(--bg-panel)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'var(--bg-panel)',
        color: 'var(--text-secondary)',
      },
      '& .cm-selectionBackground, ::selection': {
        backgroundColor: 'color-mix(in srgb, var(--accent) 25%, transparent)',
      },
      '.cm-matchingBracket': {
        backgroundColor: 'color-mix(in srgb, var(--accent) 15%, transparent)',
        color: 'var(--accent)',
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: 'var(--accent)',
      },
      '.cm-tooltip': {
        backgroundColor: 'var(--bg-elevated)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
      },
    },
    { dark },
  )
}

/**
 * Return the complete CM6 theme extension for a given palette id.
 *
 * Since the theme body and HighlightStyle both reference CSS custom properties
 * (set on `<html>` via `data-theme`), the extension object is effectively
 * palette-independent. The only difference per palette is the `dark` flag
 * that CM6 uses for default styling fallbacks.
 */
export function getCmTheme(id: string): Extension {
  const palette = palettes[id]
  const isDark = palette ? id !== 'github-light' : true
  return [editorTheme(isDark), syntaxHighlighting(highlightStyle)]
}

/** The canonical list of CM6 theme ids — kept in sync with palettes. */
export const cmThemeIds: readonly string[] = Object.keys(palettes)
