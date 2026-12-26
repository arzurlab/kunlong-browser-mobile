export type AppIconId =
  | 'bright-vibe'
  | 'kouprey'
  | 'obsidian-gold'
  | 'pixel-art'
  | 'pop-art-comic'
  | 'aqua-frost'

export interface AppIconOption {
  id: AppIconId
  label: string
  src: string
}

export const DEFAULT_APP_ICON: AppIconId = 'bright-vibe'

export const APP_ICONS: AppIconOption[] = [
  { id: 'bright-vibe', label: 'Bright Vibe', src: '/icons/bright-vibe.png' },
  { id: 'kouprey', label: 'Kouprey', src: '/icons/kouprey.png' },
  { id: 'obsidian-gold', label: 'Obsidian Gold', src: '/icons/obsidian-gold.png' },
  { id: 'pixel-art', label: 'Pixel Art', src: '/icons/pixel-art.png' },
  { id: 'pop-art-comic', label: 'Pop Art Comic', src: '/icons/pop-art-comic.png' },
  { id: 'aqua-frost', label: 'Aqua Frost', src: '/icons/aqua-frost.png' }
]

export function isAppIconId(value: string | undefined | null): value is AppIconId {
  return APP_ICONS.some((icon) => icon.id === value)
}

export function getAppIconSrc(id: string | undefined | null): string {
  const match = APP_ICONS.find((icon) => icon.id === id)
  return (match ?? APP_ICONS[0]).src
}
