export interface Palette {
  bgApp: string
  bgPanel: string
  bgElevated: string
  bgInput: string
  textPrimary: string
  textSecondary: string
  textMuted: string
  border: string
  borderSubtle: string
  accent: string
  accentHover: string
  accentText: string
  success: string
  warning: string
  error: string
  info: string
  syntaxKeyword: string
  syntaxString: string
  syntaxNumber: string
  syntaxComment: string
  syntaxFunction: string
  syntaxVariable: string
  syntaxType: string
}

export const oneDark: Palette = {
  bgApp: '#282c34',
  bgPanel: '#21252b',
  bgElevated: '#2c313a',
  bgInput: '#1d2026',
  textPrimary: '#abb2bf',
  textSecondary: '#828c99',
  textMuted: '#5c6370',
  border: '#3e4451',
  borderSubtle: '#2c313a',
  accent: '#61afef',
  accentHover: '#7bc0f4',
  accentText: '#1d2026',
  success: '#98c379',
  warning: '#e5c07b',
  error: '#e06c75',
  info: '#56b6c2',
  syntaxKeyword: '#c678dd',
  syntaxString: '#98c379',
  syntaxNumber: '#d19a66',
  syntaxComment: '#7f848e',
  syntaxFunction: '#61afef',
  syntaxVariable: '#e06c75',
  syntaxType: '#e5c07b',
}

export const githubLight: Palette = {
  bgApp: '#ffffff',
  bgPanel: '#f6f8fa',
  bgElevated: '#ffffff',
  bgInput: '#f6f8fa',
  textPrimary: '#1f2328',
  textSecondary: '#656d76',
  textMuted: '#8c959f',
  border: '#d0d7de',
  borderSubtle: '#eaeef2',
  accent: '#0969da',
  accentHover: '#0550ae',
  accentText: '#ffffff',
  success: '#1a7f37',
  warning: '#9a6700',
  error: '#cf222e',
  info: '#0969da',
  syntaxKeyword: '#cf222e',
  syntaxString: '#0a3069',
  syntaxNumber: '#0550ae',
  syntaxComment: '#6e7781',
  syntaxFunction: '#8250df',
  syntaxVariable: '#953800',
  syntaxType: '#953800',
}

export const dracula: Palette = {
  bgApp: '#282a36',
  bgPanel: '#21222c',
  bgElevated: '#44475a',
  bgInput: '#1e1f29',
  textPrimary: '#f8f8f2',
  textSecondary: '#bfbfbf',
  textMuted: '#6272a4',
  border: '#44475a',
  borderSubtle: '#313340',
  accent: '#bd93f9',
  accentHover: '#d4b5ff',
  accentText: '#282a36',
  success: '#50fa7b',
  warning: '#f1fa8c',
  error: '#ff5555',
  info: '#8be9fd',
  syntaxKeyword: '#ff79c6',
  syntaxString: '#f1fa8c',
  syntaxNumber: '#bd93f9',
  syntaxComment: '#6272a4',
  syntaxFunction: '#50fa7b',
  syntaxVariable: '#f8f8f2',
  syntaxType: '#8be9fd',
}

export const nord: Palette = {
  bgApp: '#2e3440',
  bgPanel: '#2e3440',
  bgElevated: '#3b4252',
  bgInput: '#2e3440',
  textPrimary: '#d8dee9',
  textSecondary: '#abb2bf',
  textMuted: '#616e88',
  border: '#4c566a',
  borderSubtle: '#3b4252',
  accent: '#88c0d0',
  accentHover: '#9fcce0',
  accentText: '#2e3440',
  success: '#a3be8c',
  warning: '#ebcb8b',
  error: '#bf616a',
  info: '#81a1c1',
  syntaxKeyword: '#81a1c1',
  syntaxString: '#a3be8c',
  syntaxNumber: '#b48ead',
  syntaxComment: '#616e88',
  syntaxFunction: '#88c0d0',
  syntaxVariable: '#d8dee9',
  syntaxType: '#8fbcbb',
}

export const solarized: Palette = {
  bgApp: '#002b36',
  bgPanel: '#073642',
  bgElevated: '#073642',
  bgInput: '#002b36',
  textPrimary: '#839496',
  textSecondary: '#586e75',
  textMuted: '#586e75',
  border: '#0a4b5c',
  borderSubtle: '#073642',
  accent: '#268bd2',
  accentHover: '#2aa198',
  accentText: '#002b36',
  success: '#859900',
  warning: '#b58900',
  error: '#dc322f',
  info: '#2aa198',
  syntaxKeyword: '#cb4b16',
  syntaxString: '#859900',
  syntaxNumber: '#d33682',
  syntaxComment: '#586e75',
  syntaxFunction: '#268bd2',
  syntaxVariable: '#b58900',
  syntaxType: '#b58900',
}

export const monokai: Palette = {
  bgApp: '#272822',
  bgPanel: '#1e1f1c',
  bgElevated: '#3e3d32',
  bgInput: '#1e1f1c',
  textPrimary: '#f8f8f2',
  textSecondary: '#a6a6a6',
  textMuted: '#75715e',
  border: '#3e3d32',
  borderSubtle: '#31322a',
  accent: '#66d9ef',
  accentHover: '#a1efe4',
  accentText: '#272822',
  success: '#a6e22e',
  warning: '#e6db74',
  error: '#f92672',
  info: '#66d9ef',
  syntaxKeyword: '#f92672',
  syntaxString: '#e6db74',
  syntaxNumber: '#ae81ff',
  syntaxComment: '#75715e',
  syntaxFunction: '#a6e22e',
  syntaxVariable: '#f8f8f2',
  syntaxType: '#66d9ef',
}

export const palettes: Record<string, Palette> = {
  'one-dark': oneDark,
  'github-light': githubLight,
  dracula,
  nord,
  solarized,
  monokai,
}

export const paletteIds = Object.keys(palettes)
