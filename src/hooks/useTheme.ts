import { useRunTSStore } from '../lib/store.ts'
import { themes } from '../lib/themes.ts'

export type ThemeId = string

/**
 * Thin convenience wrapper over the zustand store — theme state lives in
 * exactly one place (the store) so every consumer stays in sync.
 */
export function useTheme(): { theme: ThemeId; setTheme: (id: ThemeId) => void; availableThemes: typeof themes } {
  const theme = useRunTSStore((s) => s.theme)
  const setTheme = useRunTSStore((s) => s.setTheme)
  return { theme, setTheme, availableThemes: themes }
}
