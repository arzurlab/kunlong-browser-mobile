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

export const browserFonts: Record<BrowserFont, { label: string; family: string }> = {
  system: { label: 'System UI (default)', family: 'system-ui, sans-serif' },
  sans: { label: 'Sans serif', family: 'Arial, "Liberation Sans", sans-serif' },
  inter: { label: 'Inter', family: '"Inter", system-ui, sans-serif' },
  roboto: { label: 'Roboto', family: '"Roboto", system-ui, sans-serif' },
  'dm-sans': { label: 'DM Sans', family: '"DM Sans", system-ui, sans-serif' },
  nunito: { label: 'Nunito', family: '"Nunito", system-ui, sans-serif' },
  'noto-sans-khmer': { label: 'Noto Sans Khmer', family: '"Noto Sans Khmer", system-ui, sans-serif' },
  serif: { label: 'Serif', family: 'Georgia, "Liberation Serif", serif' },
  lora: { label: 'Lora', family: '"Lora", Georgia, serif' },
  'source-serif-4': { label: 'Source Serif 4', family: '"Source Serif 4", Georgia, serif' },
  mono: { label: 'Monospace', family: 'ui-monospace, Consolas, monospace' },
  'jetbrains-mono': { label: 'JetBrains Mono', family: '"JetBrains Mono", ui-monospace, monospace' }
}

export function resolveBrowserFont(value: unknown): BrowserFont {
  return BROWSER_FONTS.find((id) => id === value) ?? 'system'
}
