import { EditorView } from '@codemirror/view'
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import type { Extension } from '@codemirror/state'
import { palettes } from './palettes.ts'

/**
 * Shared HighlightStyle for all palettes.
 *
 * Each spec uses an explicit `class` property instead of `color` so that
 * CM6 skips its style-mod StyleModule entirely (no random class names,
 * no runtime <style> injection). The actual colors live in the static
 * CSS rules in global.css (`.cm-hl-*`), which reference CSS custom
 * properties set by the current `data-theme` on <html>. This makes
 * syntax highlighting work even in Tauri's WebView2 where style-mod's
 * dynamically injected <style> tags fail under the tauri:// protocol.
 */
const highlightStyle = HighlightStyle.define([
  { tag: t.keyword, class: 'cm-hl-keyword' },
  { tag: [t.string, t.regexp], class: 'cm-hl-string' },
  { tag: [t.comment, t.lineComment, t.blockComment], class: 'cm-hl-comment' },
  { tag: t.number, class: 'cm-hl-number' },
  { tag: t.function(t.variableName), class: 'cm-hl-function' },
  { tag: t.typeName, class: 'cm-hl-type' },
  { tag: t.variableName, class: 'cm-hl-variable' },
  { tag: t.propertyName, class: 'cm-hl-variable' },
  { tag: [t.bool, t.null], class: 'cm-hl-keyword' },
  { tag: t.operator, class: 'cm-hl-operator' },
  { tag: t.punctuation, class: 'cm-hl-punctuation' },
  { tag: t.bracket, class: 'cm-hl-bracket' },
  { tag: t.attributeName, class: 'cm-hl-function' },
  { tag: t.attributeValue, class: 'cm-hl-string' },
  { tag: t.tagName, class: 'cm-hl-keyword' },
  { tag: t.self, class: 'cm-hl-keyword' },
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
