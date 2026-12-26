import type { SearchEngineId } from '../../lib/searchEngines'

export type StartPageLayout = 'lumora' | 'zen' | 'cutout' | 'classic'
export type StartPageWallpaper = 'aurora' | 'midnight' | 'ocean' | 'sunset' | 'ember' | 'minimal'

export interface StartPagePrefs {
  layout: StartPageLayout
  wallpaper: StartPageWallpaper
  greetingName: string
  customBgUrl: string
  bgDim: number
  clock24h: boolean
  showSeconds: boolean
  showClockGreeting: boolean
  showQuickEngines: boolean
  showShortcuts: boolean
  showBento: boolean
  compactMode: boolean
}

export interface PinnedShortcut {
  id: string
  title: string
  url: string
  origin: string
  host: string
}

export interface ShortcutTileData {
  id: string
  origin: string
  host: string
  title: string
  url: string
  favicon?: string | null
  pinned: boolean
}

export interface RecentSearchItem {
  query: string
  engineId?: SearchEngineId
  timestamp: number
}

export interface StartPageTask {
  id: string
  text: string
  done: boolean
}

export const DEFAULT_PREFS: StartPagePrefs = {
  layout: 'lumora',
  wallpaper: 'aurora',
  greetingName: '',
  customBgUrl: '',
  bgDim: 55,
  clock24h: false,
  showSeconds: false,
  showClockGreeting: true,
  showQuickEngines: true,
  showShortcuts: true,
  showBento: true,
  compactMode: false
}

export const LAYOUT_OPTIONS: {
  id: StartPageLayout
  name: string
  subtitle: string
}[] = [
  { id: 'lumora', name: 'Lumora', subtitle: 'Editorial split' },
  { id: 'zen', name: 'Zen', subtitle: 'Calm focus' },
  { id: 'cutout', name: 'Cutout', subtitle: 'Twin stats' },
  { id: 'classic', name: 'Classic', subtitle: 'Dashboard grid' }
]

export const WALLPAPER_OPTIONS: {
  id: StartPageWallpaper
  name: string
  swatch: string
}[] = [
  { id: 'aurora', name: 'Aurora', swatch: 'linear-gradient(135deg, #6366f1, #0ea5e9)' },
  { id: 'midnight', name: 'Midnight', swatch: 'linear-gradient(135deg, #1e293b, #0f172a)' },
  { id: 'ocean', name: 'Ocean', swatch: 'linear-gradient(135deg, #06b6d4, #2563eb)' },
  { id: 'sunset', name: 'Sunset', swatch: 'linear-gradient(135deg, #f43f5e, #f59e0b)' },
  { id: 'ember', name: 'Ember', swatch: 'linear-gradient(135deg, #ea580c, #b91c1c)' },
  { id: 'minimal', name: 'Minimal', swatch: 'linear-gradient(135deg, #52525b, #27272a)' }
]

export const DEFAULT_SUGGESTED_SITES: PinnedShortcut[] = [
  { id: 'def-ddg', title: 'DuckDuckGo', url: 'https://duckduckgo.com', origin: 'https://duckduckgo.com', host: 'duckduckgo.com' },
  { id: 'def-gh', title: 'GitHub', url: 'https://github.com', origin: 'https://github.com', host: 'github.com' },
  { id: 'def-wiki', title: 'Wikipedia', url: 'https://www.wikipedia.org', origin: 'https://www.wikipedia.org', host: 'wikipedia.org' },
  { id: 'def-yt', title: 'YouTube', url: 'https://www.youtube.com', origin: 'https://www.youtube.com', host: 'youtube.com' },
  { id: 'def-mdn', title: 'MDN', url: 'https://developer.mozilla.org', origin: 'https://developer.mozilla.org', host: 'developer.mozilla.org' },
  { id: 'def-reddit', title: 'Reddit', url: 'https://www.reddit.com', origin: 'https://www.reddit.com', host: 'reddit.com' }
]

export const PREFS_KEY = 'kl_start_page_prefs'
export const HIDDEN_KEY = 'kl_start_hidden_shortcuts'
export const PINNED_KEY = 'kl_start_pinned_shortcuts'
export const RECENT_SEARCHES_KEY = 'kl_start_recent_searches'
export const TASKS_KEY_PREFIX = 'kl_start_tasks_'

export function isStartPageLayout(value: unknown): value is StartPageLayout {
  return value === 'lumora' || value === 'zen' || value === 'cutout' || value === 'classic'
}

export function isStartPageWallpaper(value: unknown): value is StartPageWallpaper {
  return (
    value === 'aurora' ||
    value === 'midnight' ||
    value === 'ocean' ||
    value === 'sunset' ||
    value === 'ember' ||
    value === 'minimal'
  )
}

export function getWallpaperGradient(
  wallpaper: StartPageWallpaper,
  accent: string,
  engineColor: string
): string | null {
  switch (wallpaper) {
    case 'midnight':
      return 'linear-gradient(135deg, #1e293b 0%, #0f172a 55%, #312e81 100%)'
    case 'ocean':
      return 'linear-gradient(125deg, #0891b2 0%, #2563eb 50%, #0f766e 100%)'
    case 'sunset':
      return 'linear-gradient(125deg, #e11d48 0%, #f97316 50%, #7c3aed 100%)'
    case 'ember':
      return 'linear-gradient(125deg, #ea580c 0%, #dc2626 55%, #9a3412 100%)'
    case 'minimal':
      return null
    case 'aurora':
    default:
      return `linear-gradient(120deg, ${accent}cc 0%, ${engineColor}80 55%, ${accent}cc 100%)`
  }
}

export function loadPrefs(): StartPagePrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')
    if (!raw || typeof raw !== 'object') return DEFAULT_PREFS
    return {
      layout: isStartPageLayout(raw.layout) ? raw.layout : DEFAULT_PREFS.layout,
      wallpaper: isStartPageWallpaper(raw.wallpaper) ? raw.wallpaper : DEFAULT_PREFS.wallpaper,
      greetingName: typeof raw.greetingName === 'string' ? raw.greetingName : '',
      customBgUrl: typeof raw.customBgUrl === 'string' ? raw.customBgUrl : '',
      bgDim:
        typeof raw.bgDim === 'number' && Number.isFinite(raw.bgDim)
          ? Math.min(92, Math.max(15, raw.bgDim))
          : DEFAULT_PREFS.bgDim,
      clock24h: typeof raw.clock24h === 'boolean' ? raw.clock24h : DEFAULT_PREFS.clock24h,
      showSeconds: typeof raw.showSeconds === 'boolean' ? raw.showSeconds : DEFAULT_PREFS.showSeconds,
      showClockGreeting:
        typeof raw.showClockGreeting === 'boolean'
          ? raw.showClockGreeting
          : DEFAULT_PREFS.showClockGreeting,
      showQuickEngines:
        typeof raw.showQuickEngines === 'boolean'
          ? raw.showQuickEngines
          : DEFAULT_PREFS.showQuickEngines,
      showShortcuts:
        typeof raw.showShortcuts === 'boolean' ? raw.showShortcuts : DEFAULT_PREFS.showShortcuts,
      showBento: typeof raw.showBento === 'boolean' ? raw.showBento : DEFAULT_PREFS.showBento,
      compactMode: typeof raw.compactMode === 'boolean' ? raw.compactMode : DEFAULT_PREFS.compactMode
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function savePrefs(prefs: StartPagePrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {}
}

export function loadHidden(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function saveHidden(list: string[]): void {
  try {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(list.slice(-200)))
  } catch {}
}

export function loadPinnedShortcuts(): PinnedShortcut[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PINNED_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter(
        (x): x is PinnedShortcut =>
          !!x &&
          typeof x === 'object' &&
          typeof x.id === 'string' &&
          typeof x.url === 'string' &&
          typeof x.origin === 'string'
      )
      .slice(0, 24)
  } catch {
    return []
  }
}

export function savePinnedShortcuts(list: PinnedShortcut[]): void {
  try {
    localStorage.setItem(PINNED_KEY, JSON.stringify(list.slice(0, 24)))
  } catch {}
}

export function loadRecentSearches(): RecentSearchItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    const parsed: RecentSearchItem[] = []
    for (const entry of raw) {
      if (typeof entry === 'string' && entry.trim()) {
        parsed.push({ query: entry.trim(), timestamp: Date.now() })
      } else if (
        entry &&
        typeof entry === 'object' &&
        typeof entry.query === 'string' &&
        entry.query.trim()
      ) {
        parsed.push({
          query: entry.query.trim(),
          engineId: entry.engineId,
          timestamp: typeof entry.timestamp === 'number' ? entry.timestamp : Date.now()
        })
      }
    }
    return parsed.slice(0, 8)
  } catch {
    return []
  }
}

export function saveRecentSearches(list: RecentSearchItem[]): void {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list.slice(0, 8)))
  } catch {}
}

export function loadTasks(spaceId: string): StartPageTask[] {
  try {
    const raw = JSON.parse(localStorage.getItem(`${TASKS_KEY_PREFIX}${spaceId}`) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter(
      (x): x is StartPageTask =>
        !!x && typeof x.id === 'string' && typeof x.text === 'string' && typeof x.done === 'boolean'
    )
  } catch {
    return []
  }
}

export function saveTasks(spaceId: string, tasks: StartPageTask[]): void {
  try {
    localStorage.setItem(`${TASKS_KEY_PREFIX}${spaceId}`, JSON.stringify(tasks.slice(0, 50)))
  } catch {}
}

export function greetingForHour(hour: number): string {
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function shortHostLabel(raw: string): string {
  return raw
    .replace(/^www\./i, '')
    .replace(/\.(com|org|net|io|co|cc|app|dev|ai|gg|tv|me)$/i, '')
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function originOf(url: string): string {
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

export function formatRelativeTime(iso: string | Date | undefined, nowMs: number): string {
  if (!iso) return ''
  const ts = typeof iso === 'string' ? Date.parse(iso) : iso.getTime()
  if (!Number.isFinite(ts)) return ''
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay === 1) return 'Yesterday'
  if (diffDay < 7) return `${diffDay}d ago`
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

const AVATAR_COLORS = [
  '#6366f1',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6'
]

export function avatarColor(text: string): string {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

export function isPrivateStartPageUrl(url?: string | null): boolean {
  return url === 'kunlong://private' || url === 'orbit://private'
}
