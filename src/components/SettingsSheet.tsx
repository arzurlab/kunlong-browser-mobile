import { useMemo, useRef, useState } from 'react'
import {
  Check,
  Database,
  Download,
  FileCheck2,
  Globe,
  Home,
  Info,
  Keyboard,
  Languages,
  Layers,
  Palette,
  RotateCcw,
  Search,
  Settings as SettingsIcon,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
  Zap
} from 'lucide-react'
import { APP_ICONS, DEFAULT_APP_ICON, isAppIconId } from '../constants/appIcons'
import {
  ACCENT_PRESETS,
  BROWSER_THEMES,
  THEME_CATEGORIES,
  getThemePreviewColors,
  resolveThemeMode,
  type ThemeCategory
} from '../lib/browserThemes'
import { BROWSER_FONTS, browserFonts, resolveBrowserFont } from '../lib/browserFonts'
import { LANGUAGES, translate } from '../lib/i18n'
import { SEARCH_ENGINE_LIST } from '../lib/searchEngines'
import { useMobileStore } from '../store/useMobileStore'

type SettingsSection =
  | 'appearance'
  | 'languages'
  | 'startup'
  | 'search'
  | 'tabs'
  | 'privacy'
  | 'sites'
  | 'performance'
  | 'shortcuts'
  | 'backup'
  | 'about'

interface SectionDef {
  id: SettingsSection
  label: string
  i18nKey: string
  icon: typeof Palette
  keywords: string
}

const SECTIONS: SectionDef[] = [
  {
    id: 'appearance',
    label: 'Appearance',
    i18nKey: 'Appearance',
    icon: Palette,
    keywords: 'theme dark light accent color font zoom icon animation blur smooth scroll'
  },
  {
    id: 'languages',
    label: 'Languages',
    i18nKey: 'Languages',
    icon: Languages,
    keywords: 'language locale translate spellcheck dictionary'
  },
  {
    id: 'startup',
    label: 'Start',
    i18nKey: 'Start & New Tab',
    icon: Home,
    keywords: 'startup session home new tab favorites bar custom urls'
  },
  {
    id: 'search',
    label: 'Search',
    i18nKey: 'Search Engine',
    icon: Search,
    keywords: 'search engine bangs duckduckgo google suggestions'
  },
  {
    id: 'tabs',
    label: 'Tabs',
    i18nKey: 'Tabs & Spaces',
    icon: Layers,
    keywords: 'tabs spaces top mini player archive'
  },
  {
    id: 'privacy',
    label: 'Privacy',
    i18nKey: 'Privacy & Shield',
    icon: Shield,
    keywords: 'privacy shield ad tracker fingerprint https doh dns proxy tor webrtc cookie whitelist preset'
  },
  {
    id: 'sites',
    label: 'Sites',
    i18nKey: 'Site Settings',
    icon: Globe,
    keywords: 'site settings cookies whitelist exceptions local storage clear data'
  },
  {
    id: 'performance',
    label: 'Perf',
    i18nKey: 'Performance',
    icon: Zap,
    keywords: 'performance memory saver sleep timeout history ram'
  },
  {
    id: 'shortcuts',
    label: 'Shortcuts',
    i18nKey: 'Shortcuts',
    icon: Keyboard,
    keywords: 'shortcuts keyboard gestures hotkeys keybindings'
  },
  {
    id: 'backup',
    label: 'Backup',
    i18nKey: 'Data & Backup',
    icon: Database,
    keywords: 'backup export import restore json file merge replace'
  },
  {
    id: 'about',
    label: 'About',
    i18nKey: 'About',
    icon: Info,
    keywords: 'about version core update reset legal privacy policy terms'
  }
]

const WEB_COLOR_SCHEMES = [
  { id: 'match-browser', label: 'Match Browser Theme' },
  { id: 'dark', label: 'Always Dark' },
  { id: 'light', label: 'Always Light' },
  { id: 'system', label: 'Follow OS Setting' }
]

const DOH_PROVIDERS = [
  { id: 'cloudflare', label: 'Cloudflare' },
  { id: 'quad9', label: 'Quad9' },
  { id: 'mullvad', label: 'Mullvad' },
  { id: 'adguard', label: 'AdGuard' }
]

const PROXY_MODES = [
  { id: 'off', label: 'Off' },
  { id: 'system', label: 'System' },
  { id: 'tor', label: 'Tor' },
  { id: 'custom', label: 'Custom' }
]

const PROXY_URL_RE = /^(socks5|socks4|http|https):\/\/[a-z0-9.\-_[\]:]+:\d{1,5}$/i

const BACKUP_CATEGORIES = [
  'settings',
  'privacy',
  'spaces',
  'tabs',
  'bookmarks',
  'history',
  'notes'
]

const SHORTCUT_GROUPS: Array<{
  title: string
  items: Array<{ action: string; keys: string }>
}> = [
  {
    title: 'Tabs & windows',
    items: [
      { action: 'New Tab', keys: 'Ctrl / ⌘ + T' },
      { action: 'Close tab', keys: 'Ctrl / ⌘ + W' },
      { action: 'Reopen closed tab', keys: 'Ctrl / ⌘ + Shift + T' },
      { action: 'Next tab', keys: 'Ctrl + Tab' },
      { action: 'Previous tab', keys: 'Ctrl + Shift + Tab' },
      { action: 'Search Tabs', keys: 'Ctrl / ⌘ + Shift + A' }
    ]
  },
  {
    title: 'Navigation',
    items: [
      { action: 'Focus address bar', keys: 'Ctrl / ⌘ + L' },
      { action: 'Back', keys: 'Alt + ←' },
      { action: 'Forward', keys: 'Alt + →' },
      { action: 'Reload', keys: 'Ctrl / ⌘ + R' },
      { action: 'Hard reload (bypass cache)', keys: 'Ctrl / ⌘ + Shift + R' }
    ]
  },
  {
    title: 'Page & media',
    items: [
      { action: 'Find in Page', keys: 'Ctrl / ⌘ + F' },
      { action: 'Zoom in', keys: 'Ctrl / ⌘ + +' },
      { action: 'Zoom out', keys: 'Ctrl / ⌘ + -' },
      { action: 'Reset zoom', keys: 'Ctrl / ⌘ + 0' },
      { action: 'Bookmark page', keys: 'Ctrl / ⌘ + D' }
    ]
  },
  {
    title: 'Browser',
    items: [
      { action: 'Command bar', keys: 'Ctrl / ⌘ + K' },
      { action: 'History', keys: 'Ctrl / ⌘ + H' },
      { action: 'Settings', keys: 'Ctrl / ⌘ + ,' },
      { action: 'Clear browsing data', keys: 'Ctrl / ⌘ + Shift + Del' }
    ]
  }
]

const STANDARD_PRIVACY_PRESET = {
  adBlockerEnabled: true,
  trackerProtection: true,
  fingerprintResistance: false,
  httpsOnlyMode: true,
  stripTrackingParams: true,
  blockThirdPartyCookies: true,
  blockPings: true,
  strictReferrer: true,
  globalPrivacyControl: true,
  webrtcProtection: true,
  spoofLanguage: false,
  blockCookieBanners: true,
  clearCacheOnExit: false
}

const MAX_PRIVACY_PRESET = {
  adBlockerEnabled: true,
  trackerProtection: true,
  fingerprintResistance: true,
  httpsOnlyMode: true,
  stripTrackingParams: true,
  blockThirdPartyCookies: true,
  blockPings: true,
  strictReferrer: true,
  globalPrivacyControl: true,
  webrtcProtection: true,
  spoofLanguage: true,
  blockCookieBanners: true,
  clearCacheOnExit: true
}

interface ParsedBackupPreview {
  exportedAt?: string
  appVersion?: string
  spacesCount: number
  tabsCount: number
  bookmarksCount: number
  historyCount: number
  notesCount: number
  hasSettings: boolean
  hasPrivacy: boolean
}

function parseBackupPreview(raw: string): ParsedBackupPreview | null {
  if (!raw.trim()) return null
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>
    if (!obj || typeof obj !== 'object') return null
    const data = (obj.data && typeof obj.data === 'object' ? obj.data : obj) as Record<string, unknown>
    const arrLen = (v: unknown) => (Array.isArray(v) ? v.length : 0)
    const notesObj = data.notes
    const notesCount = Array.isArray(notesObj)
      ? notesObj.length
      : notesObj && typeof notesObj === 'object'
        ? Object.keys(notesObj).length
        : 0
    return {
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
      appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : undefined,
      spacesCount: arrLen(data.spaces),
      tabsCount: arrLen(data.tabs),
      bookmarksCount: arrLen(data.bookmarks),
      historyCount: arrLen(data.history),
      notesCount,
      hasSettings: Boolean(data.settings),
      hasPrivacy: Boolean(data.privacy)
    }
  } catch {
    return null
  }
}

function ToggleRow({
  label,
  desc,
  value,
  onToggle
}: {
  label: string
  desc?: string
  value: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors"
      style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {desc && <p className="text-[11px] opacity-60">{desc}</p>}
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
          value ? 'bg-emerald-500/20 text-emerald-300' : 'opacity-50'
        }`}
      >
        {value ? 'ON' : 'OFF'}
      </span>
    </button>
  )
}

export function SettingsSheet() {
  const {
    settings,
    privacy,
    coreVersion,
    updateSettings,
    resetSettings,
    updatePrivacyPrefs,
    togglePrivacyWhitelist,
    resetPrivacyStats,
    exportBackup,
    importBackup,
    clearHistory,
    setActiveSheet,
    showToast
  } = useMobileStore()

  const lang = settings?.language
  const t = (key: string) => translate(key, lang)

  const [section, setSection] = useState<SettingsSection>('appearance')
  const [navSearch, setNavSearch] = useState('')
  const [themeCategory, setThemeCategory] = useState<'all' | ThemeCategory>('all')
  const [themeQuery, setThemeQuery] = useState('')
  const [shortcutQuery, setShortcutQuery] = useState('')
  const [backupJson, setBackupJson] = useState('')
  const [backupCats, setBackupCats] = useState<string[]>(BACKUP_CATEGORIES)
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge')
  const [customUrlInput, setCustomUrlInput] = useState('')
  const [whitelistInput, setWhitelistInput] = useState('')
  const [confirmClearHistory, setConfirmClearHistory] = useState(false)
  const [confirmResetSettings, setConfirmResetSettings] = useState(false)
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const activeEngine = settings?.defaultSearchEngine ?? 'duckduckgo'
  const activeIcon = isAppIconId(settings?.appIcon) ? settings.appIcon : DEFAULT_APP_ICON
  const activeFont = resolveBrowserFont(settings?.browserFont)
  const resolvedMode = resolveThemeMode(settings?.theme)
  const customUrls = settings?.startupCustomUrls ?? []
  const p = privacy?.prefs

  const filteredSections = useMemo(() => {
    const q = navSearch.trim().toLowerCase()
    if (!q) return SECTIONS
    return SECTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        t(s.i18nKey).toLowerCase().includes(q) ||
        s.keywords.includes(q)
    )
  }, [navSearch, lang])

  const filteredThemes = useMemo(() => {
    const q = themeQuery.trim().toLowerCase()
    return BROWSER_THEMES.filter((theme) => {
      if (themeCategory !== 'all' && theme.category !== themeCategory) return false
      if (q && !theme.name.toLowerCase().includes(q) && !theme.id.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [themeCategory, themeQuery])

  const filteredShortcutGroups = useMemo(() => {
    const q = shortcutQuery.trim().toLowerCase()
    if (!q) return SHORTCUT_GROUPS
    return SHORTCUT_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (item) =>
          item.action.toLowerCase().includes(q) ||
          t(item.action).toLowerCase().includes(q) ||
          item.keys.toLowerCase().includes(q)
      )
    })).filter((g) => g.items.length > 0)
  }, [shortcutQuery, lang])

  const backupPreview = useMemo(() => parseBackupPreview(backupJson), [backupJson])

  const isMaxPrivacy = Boolean(
    p &&
      p.adBlockerEnabled &&
      p.trackerProtection &&
      p.fingerprintResistance &&
      p.httpsOnlyMode &&
      p.stripTrackingParams &&
      p.blockThirdPartyCookies &&
      p.blockPings &&
      p.strictReferrer &&
      p.globalPrivacyControl &&
      p.webrtcProtection &&
      p.spoofLanguage &&
      p.blockCookieBanners &&
      p.clearCacheOnExit
  )

  const handleSelectSection = (id: SettingsSection) => {
    setSection(id)
    setConfirmClearHistory(false)
    setConfirmResetSettings(false)
  }

  const handleExport = async (downloadFile = false) => {
    if (backupCats.length === 0) {
      showToast('Select at least one category to export')
      return
    }
    const res = await exportBackup(backupCats)
    if (!res) {
      showToast('Backup export requires desktop/mobile app runtime')
      return
    }
    setBackupJson(res.json)
    if (downloadFile) {
      try {
        const blob = new Blob([res.json], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `kunlong-backup-${new Date().toISOString().slice(0, 10)}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      } catch {
        // Fallback to clipboard only
      }
    }
    await navigator.clipboard?.writeText(res.json).catch(() => {})
    showToast(
      `Exported (${res.counts.spaces} spaces, ${res.counts.bookmarks} bookmarks)`
    )
  }

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      setBackupJson(text)
      const parsed = parseBackupPreview(text)
      if (!parsed) {
        showToast('Invalid JSON backup file')
      } else {
        showToast(`Loaded backup (${parsed.spacesCount} spaces, ${parsed.tabsCount} tabs)`)
      }
    } catch {
      showToast('Failed to read backup file')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleImport = async () => {
    if (!backupJson.trim()) {
      showToast('Paste or upload backup JSON first')
      return
    }
    try {
      const res = await importBackup(backupJson, importMode)
      if (res) {
        showToast(`Imported (${res.mode})`)
        setBackupJson('')
      }
    } catch {
      showToast('Invalid backup JSON')
    }
  }

  const handleAddWhitelist = async () => {
    const raw = whitelistInput.trim().toLowerCase()
    if (!raw) return
    const normalized = raw.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    if (!normalized) return
    await togglePrivacyWhitelist(normalized)
    setWhitelistInput('')
    showToast(`Updated exception for ${normalized}`)
  }

  const customProxyValid = !p?.proxyUrl || PROXY_URL_RE.test(p.proxyUrl.trim())

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col backdrop-blur-md"
      style={{ backgroundColor: 'var(--kl-bg)', color: 'var(--kl-fg)' }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <SettingsIcon className="h-4 w-4 shrink-0" style={{ color: 'var(--kl-accent)' }} />
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold leading-tight">{t('Settings')}</h2>
            <p className="truncate text-[10px] opacity-60">
              {t('Preferences auto-save instantly')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 opacity-70"
          aria-label="Close settings"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Search bar for filtering sections */}
      <div className="border-b px-3 py-2" style={{ borderColor: 'var(--kl-border)' }}>
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-1.5"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <Search className="h-3.5 w-3.5 shrink-0 opacity-50" />
          <input
            type="search"
            value={navSearch}
            onChange={(e) => {
              const val = e.target.value
              setNavSearch(val)
              const q = val.trim().toLowerCase()
              if (q) {
                const firstMatch = SECTIONS.find(
                  (s) =>
                    s.label.toLowerCase().includes(q) ||
                    t(s.i18nKey).toLowerCase().includes(q) ||
                    s.keywords.includes(q)
                )
                if (firstMatch && firstMatch.id !== section) {
                  setSection(firstMatch.id)
                }
              }
            }}
            placeholder="Search settings (theme, proxy, backup, font...)"
            className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
          />
          {navSearch && (
            <button
              type="button"
              onClick={() => setNavSearch('')}
              className="rounded-full p-0.5 opacity-60"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Horizontal section tabs */}
      <div
        className="flex gap-1.5 overflow-x-auto border-b px-3 py-2"
        style={{ borderColor: 'var(--kl-border)' }}
      >
        {filteredSections.length === 0 ? (
          <p className="py-1 text-xs opacity-60">No matching settings sections.</p>
        ) : (
          filteredSections.map((s) => {
            const Icon = s.icon
            const active = section === s.id
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSection(s.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: active ? 'var(--kl-accent)' : 'var(--kl-border)',
                  backgroundColor: active ? 'var(--kl-accent)' : 'var(--kl-surface)',
                  color: active ? '#ffffff' : 'var(--kl-fg)'
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {s.label}
              </button>
            )
          })
        )}
      </div>

      {/* Section content */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {section === 'appearance' && (
          <>
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('Theme Mode')}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(['light', 'dark', 'system'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => void updateSettings({ theme: mode })}
                    className="rounded-xl border py-2 text-xs font-semibold capitalize"
                    style={{
                      borderColor: settings?.theme === mode ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {t(mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System')}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('Accent Color Presets')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {ACCENT_PRESETS.map((preset) => {
                  const selected = settings?.accentPreset === preset.id
                  const swatchHex = resolvedMode === 'light' ? preset.lightPrimary : preset.hex
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => void updateSettings({ accentPreset: preset.id })}
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs"
                      style={{
                        borderColor: selected ? swatchHex : 'var(--kl-border)',
                        backgroundColor: 'var(--kl-surface)'
                      }}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: swatchHex }}
                      />
                      {preset.name}
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                  Desktop Browser Themes ({filteredThemes.length}/{BROWSER_THEMES.length})
                </h3>
              </div>

              {/* Category filter chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {THEME_CATEGORIES.map((cat) => {
                  const active = themeCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setThemeCategory(cat.id)}
                      className="shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium"
                      style={{
                        borderColor: active ? 'var(--kl-accent)' : 'var(--kl-border)',
                        backgroundColor: active ? 'var(--kl-accent)' : 'var(--kl-surface)',
                        color: active ? '#fff' : 'var(--kl-fg)'
                      }}
                    >
                      {cat.label}
                    </button>
                  )
                })}
              </div>

              {/* Theme search input */}
              <input
                type="search"
                value={themeQuery}
                onChange={(e) => setThemeQuery(e.target.value)}
                placeholder="Filter themes..."
                className="w-full rounded-xl border bg-transparent px-3 py-1.5 text-xs outline-none placeholder:opacity-50"
                style={{ borderColor: 'var(--kl-border)' }}
              />

              {/* Split light/dark preview swatches */}
              <div className="grid grid-cols-2 gap-2">
                {filteredThemes.map((theme) => {
                  const selected = settings?.accentPreset === theme.id
                  const lightPreview = getThemePreviewColors(theme.id, 'light')
                  const darkPreview = getThemePreviewColors(theme.id, 'dark')
                  const activePreview = resolvedMode === 'light' ? lightPreview : darkPreview
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => void updateSettings({ accentPreset: theme.id })}
                      className="flex flex-col gap-1.5 rounded-xl border p-2 text-left text-xs font-medium"
                      style={{
                        borderColor: selected ? activePreview.primary : 'var(--kl-border)',
                        backgroundColor: activePreview.background,
                        color: activePreview.foreground
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="truncate">{theme.name}</span>
                        {selected && (
                          <Check
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: activePreview.primary }}
                          />
                        )}
                      </div>
                      <div className="flex h-4 w-full overflow-hidden rounded-md border border-black/15">
                        {/* Light half */}
                        <span
                          className="flex w-1/2 items-center justify-center gap-1"
                          style={{ backgroundColor: lightPreview.background }}
                        >
                          <span
                            className="h-full w-2"
                            style={{ backgroundColor: lightPreview.chrome }}
                          />
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: lightPreview.primary }}
                          />
                        </span>
                        {/* Dark half */}
                        <span
                          className="flex w-1/2 items-center justify-center gap-1"
                          style={{ backgroundColor: darkPreview.background }}
                        >
                          <span
                            className="h-full w-2"
                            style={{ backgroundColor: darkPreview.chrome }}
                          />
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: darkPreview.primary }}
                          />
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('Website Original Color Scheme')}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {WEB_COLOR_SCHEMES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void updateSettings({ webColorScheme: opt.id })}
                    className="rounded-xl border px-3 py-2 text-left text-xs font-medium"
                    style={{
                      borderColor:
                        settings?.webColorScheme === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {t(opt.label)}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Browser Font
              </h3>
              <select
                value={activeFont}
                onChange={(e) => void updateSettings({ browserFont: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                {BROWSER_FONTS.map((fontId) => (
                  <option key={fontId} value={fontId} className="bg-slate-900 text-slate-100">
                    {browserFonts[fontId].label}
                  </option>
                ))}
              </select>
              <div
                className="rounded-xl border px-3.5 py-2.5 text-sm"
                style={{
                  borderColor: 'var(--kl-border)',
                  backgroundColor: 'var(--kl-surface)',
                  fontFamily: browserFonts[activeFont].family
                }}
              >
                {browserFonts[activeFont].sample ??
                  'The quick brown fox jumps over the lazy dog. 0123456789'}
              </div>
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                  {t('Default Page Zoom Level')}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold">{settings?.defaultZoom ?? 100}%</span>
                  {(settings?.defaultZoom ?? 100) !== 100 && (
                    <button
                      type="button"
                      onClick={() => void updateSettings({ defaultZoom: 100 })}
                      className="rounded px-1.5 py-0.5 text-[10px] font-medium opacity-75"
                      style={{ backgroundColor: 'var(--kl-surface)' }}
                    >
                      {t('Reset')}
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={50}
                max={200}
                step={5}
                value={settings?.defaultZoom ?? 100}
                onChange={(e) => void updateSettings({ defaultZoom: Number(e.target.value) })}
                className="w-full"
              />
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                App Icon
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {APP_ICONS.map((icon) => {
                  const selected = activeIcon === icon.id
                  return (
                    <button
                      key={icon.id}
                      type="button"
                      onClick={() => void updateSettings({ appIcon: icon.id })}
                      className="relative flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-center"
                      style={{
                        borderColor: selected ? 'var(--kl-accent)' : 'var(--kl-border)',
                        backgroundColor: 'var(--kl-surface)'
                      }}
                      aria-pressed={selected}
                    >
                      {selected && (
                        <span
                          className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: 'var(--kl-accent)' }}
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      )}
                      <img
                        src={icon.src}
                        alt={icon.label}
                        className="h-14 w-14 rounded-2xl object-cover shadow-md"
                      />
                      <span className="text-[11px] font-medium leading-tight">{icon.label}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="space-y-2">
              <ToggleRow
                label="Blur Links"
                desc="Blur URLs and links when idle"
                value={Boolean(settings?.blurLinks)}
                onToggle={() => void updateSettings({ blurLinks: !settings?.blurLinks })}
              />
              <ToggleRow
                label="Smooth Scrolling"
                desc="Use smooth animations while scrolling"
                value={settings?.smoothScrolling !== false}
                onToggle={() =>
                  void updateSettings({ smoothScrolling: !(settings?.smoothScrolling !== false) })
                }
              />
              <ToggleRow
                label={t('Theme animations')}
                desc="Enable subtle theme visual effects"
                value={settings?.themeAnimations !== false}
                onToggle={() =>
                  void updateSettings({ themeAnimations: !(settings?.themeAnimations !== false) })
                }
              />
              <ToggleRow
                label={t('Start page scene animations')}
                desc="Animate start page elements"
                value={settings?.startPageSceneAnimations !== false}
                onToggle={() =>
                  void updateSettings({
                    startPageSceneAnimations: !(settings?.startPageSceneAnimations !== false)
                  })
                }
              />
            </section>
          </>
        )}

        {section === 'languages' && (
          <section className="space-y-3">
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('Interface language')}
              </h3>
              <select
                value={settings?.language ?? 'system'}
                onChange={(e) => void updateSettings({ language: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900 text-slate-100">
                    {l.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] opacity-60">
                13 languages supported with desktop translation parity across menus and settings.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('Translate pages to')}
              </h3>
              <select
                value={settings?.translateTo ?? ''}
                onChange={(e) => void updateSettings({ translateTo: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <option value="" className="bg-slate-900 text-slate-100">
                  {t('Same as interface')}
                </option>
                {LANGUAGES.filter((l) => l.id !== 'system').map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900 text-slate-100">
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <ToggleRow
              label={t('Check spelling as you type')}
              desc="Check spelling while typing"
              value={settings?.spellcheck !== false}
              onToggle={() =>
                void updateSettings({ spellcheck: !(settings?.spellcheck !== false) })
              }
            />
          </section>
        )}

        {section === 'startup' && (
          <section className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('On startup')}
              </h3>
              {[
                { id: 'previous-session', label: 'Restore previous session' },
                { id: 'new-tab', label: 'Open New Tab page' },
                { id: 'custom-urls', label: 'Open specific pages' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void updateSettings({ startupBehavior: opt.id })}
                  className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    borderColor:
                      settings?.startupBehavior === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                    backgroundColor: 'var(--kl-surface)'
                  }}
                >
                  <span>{opt.label}</span>
                  {settings?.startupBehavior === opt.id && (
                    <Check className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
                  )}
                </button>
              ))}
            </div>

            {settings?.startupBehavior === 'custom-urls' && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="https://example.com"
                    className="flex-1 rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                    style={{ borderColor: 'var(--kl-border)' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customUrlInput.trim()) return
                      void updateSettings({
                        startupCustomUrls: [...customUrls, customUrlInput.trim()]
                      })
                      setCustomUrlInput('')
                    }}
                    className="rounded-xl px-3 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--kl-accent)' }}
                  >
                    {t('Add')}
                  </button>
                </div>
                {customUrls.map((u, idx) => (
                  <div
                    key={`${u}-${idx}`}
                    className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                    style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                  >
                    <span className="truncate">{u}</span>
                    <button
                      type="button"
                      onClick={() =>
                        void updateSettings({
                          startupCustomUrls: customUrls.filter((_, i) => i !== idx)
                        })
                      }
                      className="text-rose-400"
                    >
                      {t('Remove')}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('New tab opens')}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'start-page', label: t('Kunlong start page') },
                  { id: 'command-bar', label: 'Search Home' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void updateSettings({ newTabPage: opt.id })}
                    className="rounded-xl border px-3 py-2.5 text-xs font-medium"
                    style={{
                      borderColor:
                        settings?.newTabPage === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('Show favorites bar')}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'always', label: t('Always') },
                  { id: 'new-tab', label: t('Only on new tabs') },
                  { id: 'never', label: t('Never') }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void updateSettings({ favoritesBar: opt.id })}
                    className="rounded-xl border px-2 py-2 text-xs font-medium"
                    style={{
                      borderColor:
                        settings?.favoritesBar === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {section === 'search' && (
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
              {t('Search Engine')} (with !bangs)
            </h3>
            <div className="space-y-1.5">
              {SEARCH_ENGINE_LIST.map((engine) => (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => void updateSettings({ defaultSearchEngine: engine.id })}
                  className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left"
                  style={{
                    borderColor:
                      activeEngine === engine.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                    backgroundColor: 'var(--kl-surface)'
                  }}
                >
                  <div>
                    <p className="text-sm font-medium">{engine.name}</p>
                    <p className="text-[11px] opacity-60">
                      {engine.description} · {engine.bangs.join(', ')}
                    </p>
                  </div>
                  {activeEngine === engine.id && (
                    <span className="text-xs font-semibold" style={{ color: 'var(--kl-accent)' }}>
                      Active
                    </span>
                  )}
                </button>
              ))}
            </div>
            <ToggleRow
              label="Search Suggestions"
              desc="Show live suggestions while typing"
              value={settings?.searchSuggestions !== false}
              onToggle={() =>
                void updateSettings({ searchSuggestions: !(settings?.searchSuggestions !== false) })
              }
            />
            <div
              className="rounded-xl border p-3 text-[11px] opacity-75"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              Tip: Prefix any query with a bang like <code>!g</code>, <code>!ddg</code>,{' '}
              <code>!w</code>, or <code>!yt</code> to search that engine directly.
            </div>
          </section>
        )}

        {section === 'tabs' && (
          <section className="space-y-3">
            <ToggleRow
              label={t('Add new tabs to the top')}
              desc="Place new tabs at the start of the list"
              value={Boolean(settings?.newTabsOnTop)}
              onToggle={() => void updateSettings({ newTabsOnTop: !settings?.newTabsOnTop })}
            />
            <ToggleRow
              label={t('Auto floating video mini-player')}
              desc="Keep playing videos visible when switching tabs"
              value={Boolean(settings?.autoMiniPlayer)}
              onToggle={() => void updateSettings({ autoMiniPlayer: !settings?.autoMiniPlayer })}
            />
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Auto-Archive Inactive Tabs
              </h3>
              <select
                value={settings?.autoArchiveDuration ?? 'off'}
                onChange={(e) => void updateSettings({ autoArchiveDuration: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <option value="off" className="bg-slate-900">Off</option>
                <option value="12h" className="bg-slate-900">After 12 hours</option>
                <option value="24h" className="bg-slate-900">After 24 hours</option>
                <option value="3d" className="bg-slate-900">After 3 days</option>
                <option value="7d" className="bg-slate-900">After 7 days</option>
              </select>
            </div>
          </section>
        )}

        {section === 'privacy' && p && (
          <section className="space-y-2.5">
            {/* Maximum Privacy / Standard Preset Card */}
            <div
              className="space-y-2.5 rounded-2xl border p-3.5"
              style={{ borderColor: 'var(--kl-accent)', backgroundColor: 'var(--kl-surface)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold">
                    <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--kl-accent)' }} />
                    Maximum Privacy Preset
                  </p>
                  <p className="mt-0.5 text-[11px] opacity-65">
                    Enable all shields including fingerprint resistance and clearing cache on exit.
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{ backgroundColor: 'var(--kl-chrome)' }}
                >
                  {isMaxPrivacy ? 'Maximum' : 'Custom / Standard'}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void updatePrivacyPrefs(STANDARD_PRIVACY_PRESET)
                    showToast('Applied Standard privacy preset')
                  }}
                  className="flex-1 rounded-xl border py-1.5 text-xs font-medium"
                  style={{ borderColor: 'var(--kl-border)' }}
                >
                  Standard Defaults
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void updatePrivacyPrefs(MAX_PRIVACY_PRESET)
                    showToast('Applied Maximum privacy preset')
                  }}
                  disabled={isMaxPrivacy}
                  className="flex-1 rounded-xl py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: 'var(--kl-accent)' }}
                >
                  Apply Maximum
                </button>
              </div>
            </div>

            <ToggleRow
              label="Ad Blocker"
              value={p.adBlockerEnabled}
              onToggle={() => void updatePrivacyPrefs({ adBlockerEnabled: !p.adBlockerEnabled })}
            />
            <ToggleRow
              label="Tracker Protection"
              value={p.trackerProtection}
              onToggle={() => void updatePrivacyPrefs({ trackerProtection: !p.trackerProtection })}
            />
            <ToggleRow
              label="Fingerprint Resistance"
              value={p.fingerprintResistance}
              onToggle={() =>
                void updatePrivacyPrefs({ fingerprintResistance: !p.fingerprintResistance })
              }
            />
            <ToggleRow
              label="HTTPS-Only Mode"
              value={p.httpsOnlyMode}
              onToggle={() => void updatePrivacyPrefs({ httpsOnlyMode: !p.httpsOnlyMode })}
            />
            <ToggleRow
              label="Strip Tracking Parameters"
              desc="Clean utm_*, fbclid, gclid from URLs"
              value={p.stripTrackingParams}
              onToggle={() =>
                void updatePrivacyPrefs({ stripTrackingParams: !p.stripTrackingParams })
              }
            />
            <ToggleRow
              label="Block 3rd-Party Cookies"
              value={p.blockThirdPartyCookies}
              onToggle={() =>
                void updatePrivacyPrefs({ blockThirdPartyCookies: !p.blockThirdPartyCookies })
              }
            />
            <ToggleRow
              label="Block Pings / Beacons"
              value={p.blockPings}
              onToggle={() => void updatePrivacyPrefs({ blockPings: !p.blockPings })}
            />
            <ToggleRow
              label="Strict Referrer"
              value={p.strictReferrer}
              onToggle={() => void updatePrivacyPrefs({ strictReferrer: !p.strictReferrer })}
            />
            <ToggleRow
              label="Global Privacy Control"
              value={p.globalPrivacyControl}
              onToggle={() =>
                void updatePrivacyPrefs({ globalPrivacyControl: !p.globalPrivacyControl })
              }
            />
            <ToggleRow
              label="WebRTC Protection"
              value={p.webrtcProtection}
              onToggle={() => void updatePrivacyPrefs({ webrtcProtection: !p.webrtcProtection })}
            />
            <ToggleRow
              label="Spoof Language"
              value={p.spoofLanguage}
              onToggle={() => void updatePrivacyPrefs({ spoofLanguage: !p.spoofLanguage })}
            />
            <ToggleRow
              label="Block Cookie Banners"
              value={p.blockCookieBanners}
              onToggle={() =>
                void updatePrivacyPrefs({ blockCookieBanners: !p.blockCookieBanners })
              }
            />
            <ToggleRow
              label="Clear Cache on Exit"
              value={p.clearCacheOnExit}
              onToggle={() => void updatePrivacyPrefs({ clearCacheOnExit: !p.clearCacheOnExit })}
            />
            <ToggleRow
              label={t('Warn about dangerous sites')}
              desc="Warn about phishing and malware sites"
              value={settings?.safeBrowsing !== false}
              onToggle={() =>
                void updateSettings({ safeBrowsing: !(settings?.safeBrowsing !== false) })
              }
            />
            <ToggleRow
              label="DNS-over-HTTPS"
              value={p.dnsOverHttps}
              onToggle={() => void updatePrivacyPrefs({ dnsOverHttps: !p.dnsOverHttps })}
            />
            {p.dnsOverHttps && (
              <select
                value={p.dohProvider}
                onChange={(e) => void updatePrivacyPrefs({ dohProvider: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                {DOH_PROVIDERS.map((d) => (
                  <option key={d.id} value={d.id} className="bg-slate-900">
                    DoH Provider: {d.label}
                  </option>
                ))}
              </select>
            )}

            <div className="space-y-1.5 pt-1">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Proxy Mode
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {PROXY_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void updatePrivacyPrefs({ proxyMode: m.id })}
                    className="rounded-lg border py-1.5 text-xs font-medium"
                    style={{
                      borderColor: p.proxyMode === m.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {p.proxyMode === 'custom' && (
                <div className="space-y-1">
                  <input
                    type="text"
                    value={p.proxyUrl}
                    onChange={(e) => void updatePrivacyPrefs({ proxyUrl: e.target.value })}
                    placeholder="socks5://127.0.0.1:9050"
                    className={`w-full rounded-xl border bg-transparent px-3 py-2 font-mono text-xs outline-none ${
                      !customProxyValid ? 'border-rose-500' : ''
                    }`}
                    style={customProxyValid ? { borderColor: 'var(--kl-border)' } : undefined}
                  />
                  {!customProxyValid && (
                    <p className="text-[11px] text-rose-400">
                      Expected format: socks5://host:port or http://host:port
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Site exceptions / whitelist */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Site Exceptions ({p.whitelistedOrigins.length})
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={whitelistInput}
                  onChange={(e) => setWhitelistInput(e.target.value)}
                  placeholder="example.com"
                  className="flex-1 rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                  style={{ borderColor: 'var(--kl-border)' }}
                />
                <button
                  type="button"
                  onClick={() => void handleAddWhitelist()}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--kl-accent)' }}
                >
                  {t('Add')}
                </button>
              </div>
              {p.whitelistedOrigins.length === 0 ? (
                <p className="text-[11px] opacity-60">
                  No sites bypassed. Shields are active everywhere.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {p.whitelistedOrigins.map((origin) => (
                    <div
                      key={origin}
                      className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                      style={{
                        borderColor: 'var(--kl-border)',
                        backgroundColor: 'var(--kl-surface)'
                      }}
                    >
                      <span className="truncate font-mono">{origin}</span>
                      <button
                        type="button"
                        onClick={() => void togglePrivacyWhitelist(origin)}
                        className="text-rose-400"
                      >
                        {t('Remove')}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reset shield stats */}
            <button
              type="button"
              onClick={() => void resetPrivacyStats()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border py-2 text-xs font-medium"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--kl-accent)' }} />
              Reset Shield Statistics
            </button>
          </section>
        )}

        {section === 'sites' && (
          <section className="space-y-3">
            <div
              className="space-y-1.5 rounded-xl border p-3.5 text-xs"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              <p className="font-semibold">{t('Cookie Access')}</p>
              <p className="opacity-70">
                Third-party cookies are currently{' '}
                <strong>{p?.blockThirdPartyCookies ? 'blocked' : 'allowed'}</strong>. Use Privacy &
                Shield to change global cookie blocking or manage site exceptions.
              </p>
              <button
                type="button"
                onClick={() => handleSelectSection('privacy')}
                className="mt-1 inline-flex rounded-lg border px-2.5 py-1 text-[11px] font-medium"
                style={{ borderColor: 'var(--kl-border)' }}
              >
                Open Privacy & Shield
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Whitelisted Sites ({p?.whitelistedOrigins.length ?? 0})
              </h3>
              {(p?.whitelistedOrigins.length ?? 0) === 0 ? (
                <p
                  className="rounded-xl border px-3.5 py-3 text-xs opacity-65"
                  style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                >
                  No site-specific exceptions configured yet.
                </p>
              ) : (
                p?.whitelistedOrigins.map((origin) => (
                  <div
                    key={origin}
                    className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{
                      borderColor: 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    <span className="truncate font-mono">{origin}</span>
                    <button
                      type="button"
                      onClick={() => void togglePrivacyWhitelist(origin)}
                      className="text-rose-400"
                    >
                      {t('Remove')}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Local Site Data Cleanup
              </h3>
              <button
                type="button"
                onClick={() => void clearHistory('all')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('Clear browsing data')}
              </button>
            </div>
          </section>
        )}

        {section === 'performance' && (
          <section className="space-y-3">
            <ToggleRow
              label="Memory Saver"
              desc="Sleep inactive tabs to reduce RAM usage"
              value={settings?.memorySaverEnabled !== false}
              onToggle={() =>
                void updateSettings({
                  memorySaverEnabled: !(settings?.memorySaverEnabled !== false)
                })
              }
            />
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="opacity-60">Sleep Timeout</span>
                <span className="font-semibold">{settings?.sleepTimeoutMinutes ?? 30} min</span>
              </div>
              <input
                type="range"
                min={5}
                max={240}
                step={5}
                value={settings?.sleepTimeoutMinutes ?? 30}
                onChange={(e) =>
                  void updateSettings({ sleepTimeoutMinutes: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>

            {confirmClearHistory ? (
              <div className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs">
                <p className="font-medium text-rose-200">
                  Clear all browsing history permanently?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(false)}
                    className="flex-1 rounded-lg border py-1.5 font-medium"
                    style={{ borderColor: 'var(--kl-border)' }}
                  >
                    {t('Cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void clearHistory('all')
                      setConfirmClearHistory(false)
                    }}
                    className="flex-1 rounded-lg bg-rose-600 py-1.5 font-semibold text-white"
                  >
                    {t('Delete')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearHistory(true)}
                className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300"
              >
                Clear All Browsing History
              </button>
            )}
          </section>
        )}

        {section === 'shortcuts' && (
          <section className="space-y-3">
            <input
              type="search"
              value={shortcutQuery}
              onChange={(e) => setShortcutQuery(e.target.value)}
              placeholder="Filter shortcuts..."
              className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs outline-none placeholder:opacity-50"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <p className="text-[11px] opacity-60">
              Reference shortcuts for external keyboards paired with your phone or tablet.
            </p>
            {filteredShortcutGroups.map((group) => (
              <div key={group.title} className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                  {t(group.title)}
                </h3>
                <div
                  className="divide-y rounded-xl border"
                  style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                >
                  {group.items.map((item) => (
                    <div
                      key={item.action}
                      className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                    >
                      <span>{t(item.action)}</span>
                      <kbd
                        className="shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px]"
                        style={{
                          borderColor: 'var(--kl-border)',
                          backgroundColor: 'var(--kl-chrome)'
                        }}
                      >
                        {item.keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {section === 'backup' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Export Categories
              </h3>
              <button
                type="button"
                onClick={() =>
                  setBackupCats((prev) =>
                    prev.length === BACKUP_CATEGORIES.length ? [] : [...BACKUP_CATEGORIES]
                  )
                }
                className="text-[11px] font-medium"
                style={{ color: 'var(--kl-accent)' }}
              >
                {backupCats.length === BACKUP_CATEGORIES.length ? 'Clear all' : 'Select all'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BACKUP_CATEGORIES.map((cat) => {
                const selected = backupCats.includes(cat)
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setBackupCats((prev) =>
                        prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                      )
                    }
                    className="rounded-full border px-2.5 py-1 text-xs capitalize"
                    style={{
                      borderColor: selected ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleExport(false)}
                className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--kl-accent)' }}
              >
                <Database className="h-3.5 w-3.5" />
                Export & Copy
              </button>
              <button
                type="button"
                onClick={() => void handleExport(true)}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <Download className="h-3.5 w-3.5" />
                Download .json
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Restore Backup
              </h3>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <Upload className="h-3 w-3" />
                Upload .json
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => void handleBackupFileSelected(e)}
              />
            </div>

            <textarea
              value={backupJson}
              onChange={(e) => setBackupJson(e.target.value)}
              placeholder="Exported JSON appears here, or paste/upload a Kunlong backup JSON to import..."
              className="h-36 w-full rounded-xl border bg-transparent p-3 font-mono text-[11px] outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />

            {/* Inspected backup preview card */}
            {backupPreview && (
              <div
                className="space-y-2 rounded-xl border p-3 text-xs"
                style={{ borderColor: 'var(--kl-accent)', backgroundColor: 'var(--kl-surface)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <FileCheck2 className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
                    Valid Backup Detected
                  </span>
                  <button
                    type="button"
                    onClick={() => setBackupJson('')}
                    className="text-[11px] opacity-60"
                  >
                    Clear
                  </button>
                </div>
                {backupPreview.exportedAt && (
                  <p className="text-[11px] opacity-65">
                    Exported {new Date(backupPreview.exportedAt).toLocaleString()}
                    {backupPreview.appVersion ? ` · v${backupPreview.appVersion}` : ''}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span
                    className="rounded-md border px-2 py-0.5"
                    style={{ borderColor: 'var(--kl-border)' }}
                  >
                    {backupPreview.spacesCount} spaces
                  </span>
                  <span
                    className="rounded-md border px-2 py-0.5"
                    style={{ borderColor: 'var(--kl-border)' }}
                  >
                    {backupPreview.tabsCount} tabs
                  </span>
                  <span
                    className="rounded-md border px-2 py-0.5"
                    style={{ borderColor: 'var(--kl-border)' }}
                  >
                    {backupPreview.bookmarksCount} bookmarks
                  </span>
                  <span
                    className="rounded-md border px-2 py-0.5"
                    style={{ borderColor: 'var(--kl-border)' }}
                  >
                    {backupPreview.historyCount} history
                  </span>
                  {backupPreview.notesCount > 0 && (
                    <span
                      className="rounded-md border px-2 py-0.5"
                      style={{ borderColor: 'var(--kl-border)' }}
                    >
                      {backupPreview.notesCount} notes
                    </span>
                  )}
                  {backupPreview.hasSettings && (
                    <span
                      className="rounded-md border px-2 py-0.5"
                      style={{ borderColor: 'var(--kl-border)' }}
                    >
                      Settings
                    </span>
                  )}
                  {backupPreview.hasPrivacy && (
                    <span
                      className="rounded-md border px-2 py-0.5"
                      style={{ borderColor: 'var(--kl-border)' }}
                    >
                      Privacy
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {(['merge', 'replace'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setImportMode(mode)}
                  className="rounded-xl border p-2.5 text-left text-xs"
                  style={{
                    borderColor:
                      importMode === mode
                        ? mode === 'replace'
                          ? '#f43f5e'
                          : 'var(--kl-accent)'
                        : 'var(--kl-border)',
                    backgroundColor: 'var(--kl-surface)'
                  }}
                >
                  <p className="font-semibold capitalize">{mode}</p>
                  <p className="mt-0.5 text-[10px] opacity-65">
                    {mode === 'merge'
                      ? 'Keep existing data and add new items'
                      : 'Overwrite existing data on import'}
                  </p>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleImport()}
              className={`w-full rounded-xl py-2.5 text-xs font-semibold ${
                importMode === 'replace' ? 'bg-rose-600 text-white' : 'border'
              }`}
              style={
                importMode === 'replace'
                  ? undefined
                  : { borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }
              }
            >
              {importMode === 'replace' ? 'Import & Replace Data' : 'Import & Merge Data'}
            </button>
          </section>
        )}

        {section === 'about' && (
          <section className="space-y-3">
            <div
              className="rounded-xl border p-4 text-xs"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              <p className="text-sm font-semibold">Kunlong Browser Mobile</p>
              <p className="mt-1 opacity-70">Shared Rust core: kunlong-core v{coreVersion}</p>
              <p className="mt-0.5 opacity-70">Desktop feature parity baseline: v0.1.27 (b45a892)</p>
            </div>
            <ToggleRow
              label={t('Update automatically')}
              desc="Check for updates automatically"
              value={settings?.autoUpdate !== false}
              onToggle={() =>
                void updateSettings({ autoUpdate: !(settings?.autoUpdate !== false) })
              }
            />

            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                {t('Legal')} & Help
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectSection('shortcuts')}
                  className="rounded-xl border py-2 text-xs font-medium"
                  style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                >
                  {t('Shortcuts')}
                </button>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="rounded-xl border py-2 text-xs font-medium"
                  style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                >
                  {t('Privacy Policy')}
                </button>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="rounded-xl border py-2 text-xs font-medium"
                  style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                >
                  {t('Terms of Use')}
                </button>
              </div>
            </div>

            {legalModal && (
              <div
                className="space-y-2 rounded-xl border p-3.5 text-xs"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold">
                    {legalModal === 'privacy' ? t('Privacy Policy') : t('Terms of Use')}
                  </p>
                  <button
                    type="button"
                    onClick={() => setLegalModal(null)}
                    className="rounded p-0.5 opacity-60"
                    aria-label="Close legal notice"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {legalModal === 'privacy' ? (
                  <p className="leading-relaxed opacity-75">
                    Kunlong Browser stores your spaces, tabs, bookmarks, notes, history, and
                    settings locally on your device. No telemetry, browsing history, or personal
                    data is uploaded by the browser. Optional features such as DNS-over-HTTPS,
                    custom proxies, or page translation contact the provider you choose.
                  </p>
                ) : (
                  <p className="leading-relaxed opacity-75">
                    Kunlong Browser is provided as-is for personal and commercial browsing. You are
                    responsible for the content you visit and any backups you export. Saved
                    passwords and live session cookies are excluded from JSON backups for security.
                  </p>
                )}
              </div>
            )}

            {confirmResetSettings ? (
              <div className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs">
                <p className="font-medium text-rose-200">
                  Reset all settings back to default values?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmResetSettings(false)}
                    className="flex-1 rounded-lg border py-1.5 font-medium"
                    style={{ borderColor: 'var(--kl-border)' }}
                  >
                    {t('Cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void resetSettings()
                      setConfirmResetSettings(false)
                    }}
                    className="flex-1 rounded-lg bg-rose-600 py-1.5 font-semibold text-white"
                  >
                    {t('Reset Defaults')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetSettings(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset All Settings to Defaults
              </button>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
