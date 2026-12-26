export const BROWSER_FONTS = [
  'system',
  'sans',
  'inter',
  'roboto',
  'dm-sans',
  'nunito',
  'noto-sans-khmer',
  'serif',
  'lora',
  'source-serif-4',
  'mono',
  'jetbrains-mono'
] as const

export type BrowserFont = (typeof BROWSER_FONTS)[number]

export type BrowserFontCategory = 'sans' | 'serif' | 'mono'

export const browserFonts: Record<
  BrowserFont,
  { label: string; family: string; category: BrowserFontCategory; sample?: string }
> = {
  system: { label: 'System UI (default)', family: 'system-ui, sans-serif', category: 'sans' },
  sans: { label: 'Sans serif', family: 'Arial, "Liberation Sans", sans-serif', category: 'sans' },
  inter: { label: 'Inter', family: '"Inter", system-ui, sans-serif', category: 'sans' },
  roboto: { label: 'Roboto', family: '"Roboto", system-ui, sans-serif', category: 'sans' },
  'dm-sans': { label: 'DM Sans', family: '"DM Sans", system-ui, sans-serif', category: 'sans' },
  nunito: { label: 'Nunito', family: '"Nunito", system-ui, sans-serif', category: 'sans' },
  'noto-sans-khmer': {
    label: 'Noto Sans Khmer',
    family: '"Noto Sans Khmer", system-ui, sans-serif',
    category: 'sans',
    sample: 'សួស្តី Kunlong 0123'
  },
  serif: { label: 'Serif', family: 'Georgia, "Liberation Serif", serif', category: 'serif' },
  lora: { label: 'Lora', family: '"Lora", Georgia, serif', category: 'serif' },
  'source-serif-4': {
    label: 'Source Serif 4',
    family: '"Source Serif 4", Georgia, serif',
    category: 'serif'
  },
  mono: { label: 'Monospace', family: 'ui-monospace, Consolas, monospace', category: 'mono' },
  'jetbrains-mono': {
    label: 'JetBrains Mono',
    family: '"JetBrains Mono", ui-monospace, monospace',
    category: 'mono'
  }
}

export function resolveBrowserFont(value: unknown): BrowserFont {
  return BROWSER_FONTS.find((id) => id === value) ?? 'system'
}
