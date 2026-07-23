export interface ThemeMeta {
  id: string
  label: string
  description: string
  isDark: boolean
  swatches: string[]
}

export const themes: ThemeMeta[] = [
  {
    id: 'one-dark',
    label: 'One Dark Pro',
    description: 'The iconic Visual Studio Code dark theme — cool greys with crisp, readable syntax.',
    isDark: true,
    swatches: ['#282c34', '#61afef', '#98c379', '#c678dd'],
  },
  {
    id: 'github-light',
    label: 'GitHub Light',
    description: 'Clean, high-contrast light theme inspired by GitHub Primer.',
    isDark: false,
    swatches: ['#ffffff', '#0969da', '#1a7f37', '#cf222e'],
  },
  {
    id: 'dracula',
    label: 'Dracula',
    description: 'A dark theme for book lovers — vibrant purples, pinks, and neon accents.',
    isDark: true,
    swatches: ['#282a36', '#bd93f9', '#50fa7b', '#ff79c6'],
  },
  {
    id: 'nord',
    label: 'Nord',
    description: 'Arctic, north-bluish color palette designed for clutter-free syntax.',
    isDark: true,
    swatches: ['#2e3440', '#88c0d0', '#a3be8c', '#81a1c1'],
  },
  {
    id: 'solarized',
    label: 'Solarized Dark',
    description: 'Ethan Schoonover’s carefully balanced low-contrast dark palette.',
    isDark: true,
    swatches: ['#002b36', '#268bd2', '#859900', '#b58900'],
  },
  {
    id: 'monokai',
    label: 'Monokai',
    description: 'Classic dark theme with warm yellows, greens, and electric cyan.',
    isDark: true,
    swatches: ['#272822', '#f92672', '#a6e22e', '#e6db74'],
  },
]

export const defaultTheme = 'one-dark'

export function getThemeById(id: string): ThemeMeta | undefined {
  return themes.find((t) => t.id === id)
}
