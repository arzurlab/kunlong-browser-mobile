export type ThemeCategory = 'seasonal' | 'ai' | 'ide' | 'classic'

export interface BrowserTheme {
  id: string
  name: string
  category: ThemeCategory
  lightPrimary: string
  darkPrimary: string
  hex: string
  light: { background: string; chrome: string; foreground: string }
  dark: { background: string; chrome: string; foreground: string }
}

export interface AccentPresetDef {
  id: string
  name: string
  hex: string
  lightPrimary: string
}

export const THEME_CATEGORIES: Array<{ id: 'all' | ThemeCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'ai', label: 'AI' },
  { id: 'ide', label: 'IDE' },
  { id: 'classic', label: 'Classic' }
]

export const ACCENT_PRESETS: AccentPresetDef[] = [
  { id: 'kunlong-blue', name: 'Kunlong Blue', hex: '#3b82f6', lightPrimary: '#1d4ed8' },
  { id: 'orbit-blue', name: 'Orbit Blue', hex: '#0ea5e9', lightPrimary: '#0369a1' },
  { id: 'nebula-violet', name: 'Nebula Violet', hex: '#8b5cf6', lightPrimary: '#6d28d9' },
  { id: 'emerald', name: 'Emerald', hex: '#10b981', lightPrimary: '#047857' },
  { id: 'amber', name: 'Amber', hex: '#f59e0b', lightPrimary: '#b45309' },
  { id: 'rose', name: 'Rose', hex: '#f43f5e', lightPrimary: '#be123c' },
  { id: 'monochrome', name: 'Monochrome', hex: '#94a3b8', lightPrimary: '#475569' }
]

const RAW_BROWSER_THEMES: Array<Omit<BrowserTheme, 'hex'>> = [
  {
    id: 'ide-christmas',
    name: 'Christmas',
    category: 'seasonal',
    lightPrimary: '#a21135',
    darkPrimary: '#ff8696',
    light: { background: '#fffaf0', chrome: '#d5eddf', foreground: '#123c30' },
    dark: { background: '#0c2b24', chrome: '#061e19', foreground: '#fff6db' }
  },
  {
    id: 'ide-new-year',
    name: 'New Year',
    category: 'seasonal',
    lightPrimary: '#805000',
    darkPrimary: '#ffda75',
    light: { background: '#fffbf3', chrome: '#e2e5fc', foreground: '#26204a' },
    dark: { background: '#151638', chrome: '#090d25', foreground: '#f4edff' }
  },
  {
    id: 'ide-spring',
    name: 'Spring',
    category: 'seasonal',
    lightPrimary: '#32651a',
    darkPrimary: '#b5e682',
    light: { background: '#fafdf4', chrome: '#e2efce', foreground: '#203b24' },
    dark: { background: '#17291e', chrome: '#101f19', foreground: '#f2f9df' }
  },
  {
    id: 'ide-summer',
    name: 'Summer',
    category: 'seasonal',
    lightPrimary: '#005e8d',
    darkPrimary: '#55daf9',
    light: { background: '#fffdf3', chrome: '#cdeffb', foreground: '#113853' },
    dark: { background: '#082d42', chrome: '#062237', foreground: '#e5faff' }
  },
  {
    id: 'ide-autumn',
    name: 'Autumn',
    category: 'seasonal',
    lightPrimary: '#973314',
    darkPrimary: '#ffb34f',
    light: { background: '#fffaef', chrome: '#f8e3be', foreground: '#48240e' },
    dark: { background: '#321f1c', chrome: '#271615', foreground: '#fff1d6' }
  },
  {
    id: 'ide-winter',
    name: 'Winter',
    category: 'seasonal',
    lightPrimary: '#354f95',
    darkPrimary: '#acd6ff',
    light: { background: '#f6fbff', chrome: '#dce8fc', foreground: '#192c4d' },
    dark: { background: '#19243c', chrome: '#10182d', foreground: '#eef6ff' }
  },
  {
    id: 'ide-claude-code',
    name: 'Claude Code',
    category: 'ai',
    lightPrimary: '#a33e20',
    darkPrimary: '#f09572',
    light: { background: '#faf9f5', chrome: '#efece3', foreground: '#36342b' },
    dark: { background: '#262624', chrome: '#1e1e1c', foreground: '#f1eee5' }
  },
  {
    id: 'ide-chatgpt',
    name: 'ChatGPT',
    category: 'ai',
    lightPrimary: '#006c52',
    darkPrimary: '#42d6a9',
    light: { background: '#fafdfc', chrome: '#e4f2ed', foreground: '#202523' },
    dark: { background: '#212121', chrome: '#171717', foreground: '#ececec' }
  },
  {
    id: 'ide-gemini',
    name: 'Gemini',
    category: 'ai',
    lightPrimary: '#254cc0',
    darkPrimary: '#a4c4ff',
    light: { background: '#f8faff', chrome: '#e4ebff', foreground: '#19223c' },
    dark: { background: '#14171f', chrome: '#101425', foreground: '#e5eaff' }
  },
  {
    id: 'ide-one-dark',
    name: 'One Dark Pro',
    category: 'ide',
    lightPrimary: '#15558e',
    darkPrimary: '#61afef',
    light: { background: '#f9fafb', chrome: '#e5e8ed', foreground: '#383a42' },
    dark: { background: '#282c34', chrome: '#21252b', foreground: '#abb2bf' }
  },
  {
    id: 'ide-dracula',
    name: 'Dracula',
    category: 'ide',
    lightPrimary: '#7340a5',
    darkPrimary: '#bd93f9',
    light: { background: '#fffbeb', chrome: '#f4eddb', foreground: '#292a36' },
    dark: { background: '#282a36', chrome: '#21222c', foreground: '#f8f8f2' }
  },
  {
    id: 'ide-tokyo-night',
    name: 'Tokyo Night',
    category: 'ide',
    lightPrimary: '#334c90',
    darkPrimary: '#7aa2f7',
    light: { background: '#f1f3fc', chrome: '#dce2f7', foreground: '#283351' },
    dark: { background: '#1a1b26', chrome: '#16161e', foreground: '#c0caf5' }
  },
  {
    id: 'ide-github',
    name: 'GitHub',
    category: 'ide',
    lightPrimary: '#075bbc',
    darkPrimary: '#58a6ff',
    light: { background: '#ffffff', chrome: '#eaeff5', foreground: '#1f2328' },
    dark: { background: '#0d1117', chrome: '#010409', foreground: '#e6edf3' }
  },
  {
    id: 'ide-nord',
    name: 'Nord',
    category: 'ide',
    lightPrimary: '#375779',
    darkPrimary: '#88c0d0',
    light: { background: '#eceff4', chrome: '#e5e9f0', foreground: '#2e3440' },
    dark: { background: '#2e3440', chrome: '#272c36', foreground: '#eceff4' }
  },
  {
    id: 'ide-monokai-pro',
    name: 'Monokai Pro',
    category: 'ide',
    lightPrimary: '#8c354b',
    darkPrimary: '#ffd866',
    light: { background: '#faf7ef', chrome: '#eeeade', foreground: '#2d2a2e' },
    dark: { background: '#2d2a2e', chrome: '#221f22', foreground: '#fcfcfa' }
  },
  {
    id: 'ide-catppuccin',
    name: 'Catppuccin',
    category: 'ide',
    lightPrimary: '#7730d4',
    darkPrimary: '#cba6f7',
    light: { background: '#f5f4fc', chrome: '#e8e5f4', foreground: '#393b55' },
    dark: { background: '#181825', chrome: '#11111b', foreground: '#cdd6f4' }
  },
  {
    id: 'ide-graphite',
    name: 'Graphite',
    category: 'classic',
    lightPrimary: '#606060',
    darkPrimary: '#aeaeae',
    light: { background: '#f0f0f0', chrome: '#eaeaea', foreground: '#333333' },
    dark: { background: '#1a1a1a', chrome: '#1f1f1f', foreground: '#d9d9d9' }
  },
  {
    id: 'ide-cyberpunk',
    name: 'Cyberpunk',
    category: 'classic',
    lightPrimary: '#ad007f',
    darkPrimary: '#ff42d6',
    light: { background: '#f8f9fa', chrome: '#f0f0ff', foreground: '#0c0c1d' },
    dark: { background: '#0c0c1d', chrome: '#10102a', foreground: '#eceff4' }
  },
  {
    id: 'ide-midnight',
    name: 'Midnight',
    category: 'classic',
    lightPrimary: '#2156ae',
    darkPrimary: '#84baff',
    light: { background: '#f7f9fc', chrome: '#d7dfef', foreground: '#152337' },
    dark: { background: '#151c28', chrome: '#0f141f', foreground: '#ebeff7' }
  },
  {
    id: 'ide-orchid',
    name: 'Orchid',
    category: 'classic',
    lightPrimary: '#7136b5',
    darkPrimary: '#c7a1ff',
    light: { background: '#faf7fc', chrome: '#e2d7ef', foreground: '#231537' },
    dark: { background: '#1e1528', chrome: '#160f1f', foreground: '#f0ebf7' }
  },
  {
    id: 'ide-lagoon',
    name: 'Lagoon',
    category: 'classic',
    lightPrimary: '#006875',
    darkPrimary: '#51d6de',
    light: { background: '#f7fcfc', chrome: '#d7ecef', foreground: '#153337' },
    dark: { background: '#152628', chrome: '#0f1d1f', foreground: '#ebf6f7' }
  },
  {
    id: 'ide-forest',
    name: 'Forest',
    category: 'classic',
    lightPrimary: '#176742',
    darkPrimary: '#70dca2',
    light: { background: '#f7fcfa', chrome: '#d7efe3', foreground: '#153727' },
    dark: { background: '#15281f', chrome: '#0f1f17', foreground: '#ebf7f1' }
  },
  {
    id: 'ide-copper',
    name: 'Copper',
    category: 'classic',
    lightPrimary: '#944314',
    darkPrimary: '#ffad70',
    light: { background: '#fcfaf7', chrome: '#efe1d7', foreground: '#372415' },
    dark: { background: '#281d15', chrome: '#1f160f', foreground: '#f7f0eb' }
  },
  {
    id: 'ide-sakura',
    name: 'Sakura',
    category: 'classic',
    lightPrimary: '#a42355',
    darkPrimary: '#ff94bf',
    light: { background: '#fcf7f9', chrome: '#efd7e0', foreground: '#371521' },
    dark: { background: '#28151c', chrome: '#1f0f15', foreground: '#f7ebef' }
  }
]

export const BROWSER_THEMES: BrowserTheme[] = RAW_BROWSER_THEMES.map((theme) => ({
  ...theme,
  hex: theme.darkPrimary
}))

export function resolveThemeMode(mode?: string): 'light' | 'dark' {
  if (mode === 'light') return 'light'
  if (mode === 'system' && typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }
  return 'dark'
}

export function getThemePreviewColors(
  themeId: string,
  mode: 'light' | 'dark'
): { background: string; chrome: string; foreground: string; primary: string } {
  const themeDef = BROWSER_THEMES.find((t) => t.id === themeId)
  if (themeDef) {
    return {
      ...themeDef[mode],
      primary: mode === 'light' ? themeDef.lightPrimary : themeDef.darkPrimary
    }
  }
  const accentDef = ACCENT_PRESETS.find((a) => a.id === themeId)
  return mode === 'light'
    ? {
        background: '#f8fafc',
        chrome: '#e2e8f0',
        foreground: '#0f172a',
        primary: accentDef?.lightPrimary ?? '#1d4ed8'
      }
    : {
        background: '#0f172a',
        chrome: '#020617',
        foreground: '#f1f5f9',
        primary: accentDef?.hex ?? '#3b82f6'
      }
}

export function applyBrowserAppearance(opts: {
  theme?: string
  accentPreset?: string
  browserFontFamily?: string
}): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const resolved = resolveThemeMode(opts.theme)
  const themeDef = BROWSER_THEMES.find((t) => t.id === opts.accentPreset)
  const accentDef = ACCENT_PRESETS.find((a) => a.id === opts.accentPreset)

  const palette = themeDef
    ? themeDef[resolved]
    : resolved === 'light'
      ? { background: '#f8fafc', chrome: '#e2e8f0', foreground: '#0f172a' }
      : { background: '#0f172a', chrome: '#020617', foreground: '#f1f5f9' }

  const primary = themeDef
    ? resolved === 'light'
      ? themeDef.lightPrimary
      : themeDef.darkPrimary
    : resolved === 'light'
      ? accentDef?.lightPrimary ?? '#1d4ed8'
      : accentDef?.hex ?? '#3b82f6'

  root.style.setProperty('--kl-bg', palette.background)
  root.style.setProperty('--kl-chrome', palette.chrome)
  root.style.setProperty('--kl-fg', palette.foreground)
  root.style.setProperty('--kl-accent', primary)
  root.style.setProperty('--kl-surface', resolved === 'light' ? 'rgba(255,255,255,0.85)' : 'rgba(15,23,42,0.75)')
  root.style.setProperty('--kl-border', resolved === 'light' ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.18)')
  root.style.colorScheme = resolved
  root.dataset.theme = resolved

  if (opts.browserFontFamily) {
    root.style.setProperty('--kl-font', opts.browserFontFamily)
    document.body.style.fontFamily = opts.browserFontFamily
  }
}
