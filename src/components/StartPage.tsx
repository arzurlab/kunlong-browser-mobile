import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Clock,
  FileText,
  Globe,
  History as HistoryIcon,
  Layers,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Settings2,
  Shield,
  SlidersHorizontal,
  X
} from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'
import { getAppIconSrc } from '../constants/appIcons'
import {
  DEFAULT_ENGINE,
  evaluateQuickAnswer,
  isSearchEngineId,
  isUrl,
  normalizeUrl,
  parseSearchBang,
  resolveNavigationInput,
  SEARCH_ENGINES,
  type SearchEngineId
} from '../lib/searchEngines'
import {
  avatarColor,
  DEFAULT_PREFS,
  DEFAULT_SUGGESTED_SITES,
  formatCompactCount,
  getWallpaperGradient,
  greetingForHour,
  hostOf,
  isPrivateStartPageUrl,
  loadHidden,
  loadPinnedShortcuts,
  loadPrefs,
  loadRecentSearches,
  originOf,
  saveHidden,
  savePinnedShortcuts,
  savePrefs,
  saveRecentSearches,
  shortHostLabel,
  type PinnedShortcut,
  type RecentSearchItem,
  type ShortcutTileData,
  type StartPagePrefs
} from './startpage/types'
import {
  bangActionLabel,
  EngineBrandGlyph,
  EngineSwitcherSheet,
  QUICK_SCOPE_ENGINES,
  QuickAnswerCard
} from './startpage/EngineCatalog'
import { PrivateStartPage } from './startpage/PrivateStartPage'
import { StartPageBento } from './startpage/StartPageBento'
import { CustomizeModal } from './startpage/CustomizeModal'

interface LocalMatch {
  id: string
  kind: 'tab' | 'bookmark' | 'history'
  title: string
  url: string
  host: string
  tabId?: string
}

function SiteIcon({
  origin,
  host,
  size = 20
}: {
  origin: string
  host: string
  size?: number
}) {
  const [failed, setFailed] = useState(false)
  const faviconUrl = origin && /^https?:/i.test(origin) ? `${origin}/favicon.ico` : ''

  if (!faviconUrl || failed) {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-lg font-bold text-white shadow-sm"
        style={{
          width: size,
          height: size,
          backgroundColor: avatarColor(host || '?'),
          fontSize: Math.max(10, Math.round(size * 0.5))
        }}
      >
        {(host || '?').charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <img
      src={faviconUrl}
      alt=""
      style={{ width: size, height: size }}
      className="shrink-0 rounded-sm object-contain"
      onError={() => setFailed(true)}
    />
  )
}

function normalizeShortcutUrl(raw: string): URL | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const u = new URL(normalizeUrl(trimmed))
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (!u.hostname) return null
    return u
  } catch {
    return null
  }
}

export function StartPage() {
  const {
    settings,
    spaces,
    activeSpaceId,
    tabs,
    activeTabId,
    bookmarks,
    history,
    notes,
    privacy,
    navigate,
    selectTab,
    saveNotes,
    toggleBookmarkRead,
    updateSearchEngine,
    setActiveSheet
  } = useMobileStore()

  const activeTab = useMemo(() => tabs.find((t) => t.id === activeTabId), [tabs, activeTabId])
  const isPrivate = Boolean(activeTab?.isPrivate || isPrivateStartPageUrl(activeTab?.url))

  // Route private tabs to dedicated PrivateStartPage (no history, shortcuts, or suggestions)
  if (isPrivate) {
    return <PrivateStartPage />
  }

  return (
    <NormalStartPage
      settings={settings}
      spaces={spaces}
      activeSpaceId={activeSpaceId}
      tabs={tabs}
      bookmarks={bookmarks}
      history={history}
      notes={notes}
      privacy={privacy}
      onNavigate={(input) => void navigate(input)}
      onSelectTab={selectTab}
      onSaveNotes={(content) => void saveNotes(content)}
      onToggleBookmarkRead={(id) => void toggleBookmarkRead(id)}
      onPinDefaultEngine={(id) => void updateSearchEngine(id)}
      onOpenSheet={setActiveSheet}
    />
  )
}

interface NormalStartPageProps {
  settings: ReturnType<typeof useMobileStore.getState>['settings']
  spaces: ReturnType<typeof useMobileStore.getState>['spaces']
  activeSpaceId: string | null
  tabs: ReturnType<typeof useMobileStore.getState>['tabs']
  bookmarks: ReturnType<typeof useMobileStore.getState>['bookmarks']
  history: ReturnType<typeof useMobileStore.getState>['history']
  notes: string
  privacy: ReturnType<typeof useMobileStore.getState>['privacy']
  onNavigate: (input: string) => void
  onSelectTab: (id: string) => void
  onSaveNotes: (content: string) => void
  onToggleBookmarkRead: (id: string) => void
  onPinDefaultEngine: (id: SearchEngineId) => void
  onOpenSheet: ReturnType<typeof useMobileStore.getState>['setActiveSheet']
}

function NormalStartPage({
  settings,
  spaces,
  activeSpaceId,
  tabs,
  bookmarks,
  history,
  notes,
  privacy,
  onNavigate,
  onSelectTab,
  onSaveNotes,
  onToggleBookmarkRead,
  onPinDefaultEngine,
  onOpenSheet
}: NormalStartPageProps) {
  const [prefs, setPrefs] = useState<StartPagePrefs>(loadPrefs)
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())

  // Search state
  const [query, setQuery] = useState('')
  const [sessionEngine, setSessionEngine] = useState<SearchEngineId | null>(null)
  const [engineOpen, setEngineOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const blurTimerRef = useRef<number | undefined>(undefined)
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(loadRecentSearches)

  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== undefined) {
        window.clearTimeout(blurTimerRef.current)
      }
    }
  }, [])

  // Shortcuts state
  const [pinnedShortcuts, setPinnedShortcuts] = useState<PinnedShortcut[]>(loadPinnedShortcuts)
  const [hiddenOrigins, setHiddenOrigins] = useState<string[]>(loadHidden)
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false)
  const [editingShortcutId, setEditingShortcutId] = useState<string | null>(null)
  const [shortcutTitle, setShortcutTitle] = useState('')
  const [shortcutUrl, setShortcutUrl] = useState('')
  const [shortcutError, setShortcutError] = useState('')
  const [manageShortcuts, setManageShortcuts] = useState(false)

  const activeSpace = spaces.find((s) => s.id === activeSpaceId)
  const accent = activeSpace?.color || '#3b82f6'
  const defaultEngine: SearchEngineId = isSearchEngineId(settings?.defaultSearchEngine)
    ? settings!.defaultSearchEngine
    : DEFAULT_ENGINE

  const detectedBang = useMemo(() => parseSearchBang(query), [query])
  const baseEngine: SearchEngineId = sessionEngine ?? defaultEngine
  const effectiveEngine: SearchEngineId = detectedBang ? detectedBang.engineId : baseEngine
  const engineMeta = SEARCH_ENGINES[effectiveEngine] || SEARCH_ENGINES[DEFAULT_ENGINE]
  const cleanQuery = detectedBang ? detectedBang.cleanQuery : query
  const quickAnswer = useMemo(() => evaluateQuickAnswer(cleanQuery), [cleanQuery])
  const looksLikeUrl = !detectedBang && isUrl(query.trim())

  const privacyBlockedTotal =
    (privacy?.stats.adsBlockedTotal ?? 0) +
    (privacy?.stats.trackersBlockedTotal ?? 0) +
    (privacy?.stats.fingerprintProbesBlockedTotal ?? 0)

  const animationsOn = settings?.startPageSceneAnimations !== false
  const wallpaperGrad = getWallpaperGradient(prefs.wallpaper, accent, engineMeta.color)

  // Clock tick
  useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), prefs.showSeconds ? 1000 : 15000)
    return () => window.clearInterval(id)
  }, [prefs.showSeconds])

  const updatePref = useCallback(
    <K extends keyof StartPagePrefs>(key: K, value: StartPagePrefs[K]) => {
      setPrefs((prev) => {
        const next = { ...prev, [key]: value }
        savePrefs(next)
        return next
      })
    },
    []
  )

  const resetPrefs = useCallback(() => {
    setPrefs(DEFAULT_PREFS)
    savePrefs(DEFAULT_PREFS)
  }, [])

  const recordRecentSearch = useCallback((rawQuery: string, engineId: SearchEngineId) => {
    const trimmed = rawQuery.trim()
    if (!trimmed || isUrl(trimmed)) return
    setRecentSearches((prev) => {
      const next: RecentSearchItem[] = [
        { query: trimmed, engineId, timestamp: Date.now() },
        ...prev.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase())
      ].slice(0, 8)
      saveRecentSearches(next)
      return next
    })
  }, [])

  const runSearch = useCallback(
    (raw: string, override?: SearchEngineId) => {
      const trimmed = raw.trim()
      if (!trimmed) return
      const bang = parseSearchBang(trimmed)
      const targetEngine = bang ? bang.engineId : (override ?? baseEngine)
      const qToRecord = bang ? bang.cleanQuery : trimmed
      if (qToRecord) recordRecentSearch(qToRecord, targetEngine)
      const resolved = resolveNavigationInput(trimmed, targetEngine)
      setSearchFocused(false)
      onNavigate(resolved)
    },
    [baseEngine, onNavigate, recordRecentSearch]
  )

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    runSearch(query)
  }

  // Local matches (open tabs, bookmarks, history)
  const localMatches = useMemo<LocalMatch[]>(() => {
    const needle = cleanQuery.trim().toLowerCase()
    if (!needle || needle.length < 2) return []
    const results: LocalMatch[] = []
    const seen = new Set<string>()

    for (const tab of tabs) {
      if (!/^https?:\/\//i.test(tab.url)) continue
      if (tab.title.toLowerCase().includes(needle) || tab.url.toLowerCase().includes(needle)) {
        if (!seen.has(tab.url)) {
          seen.add(tab.url)
          results.push({
            id: `tab-${tab.id}`,
            kind: 'tab',
            title: tab.title || hostOf(tab.url),
            url: tab.url,
            host: hostOf(tab.url),
            tabId: tab.id
          })
        }
      }
      if (results.length >= 3) break
    }

    for (const bm of bookmarks) {
      if (bm.title.toLowerCase().includes(needle) || bm.url.toLowerCase().includes(needle)) {
        if (!seen.has(bm.url)) {
          seen.add(bm.url)
          results.push({
            id: `bm-${bm.id}`,
            kind: 'bookmark',
            title: bm.title || hostOf(bm.url),
            url: bm.url,
            host: hostOf(bm.url)
          })
        }
      }
      if (results.length >= 5) break
    }

    for (const entry of history) {
      if (!/^https?:\/\//i.test(entry.url)) continue
      if (entry.title.toLowerCase().includes(needle) || entry.url.toLowerCase().includes(needle)) {
        if (!seen.has(entry.url)) {
          seen.add(entry.url)
          results.push({
            id: `hist-${entry.id}`,
            kind: 'history',
            title: entry.title || hostOf(entry.url),
            url: entry.url,
            host: hostOf(entry.url)
          })
        }
      }
      if (results.length >= 6) break
    }

    return results
  }, [bookmarks, cleanQuery, history, tabs])

  // Build shortcuts list: pinned first, then frequent from history/bookmarks, then defaults
  const shortcutTiles = useMemo<ShortcutTileData[]>(() => {
    const hiddenSet = new Set(hiddenOrigins)
    const tiles: ShortcutTileData[] = []
    const seenOrigins = new Set<string>()

    for (const p of pinnedShortcuts) {
      tiles.push({
        id: p.id,
        origin: p.origin,
        host: p.host,
        title: p.title,
        url: p.url,
        pinned: true
      })
      seenOrigins.add(p.origin)
    }

    const freq = new Map<string, { origin: string; host: string; title: string; url: string; score: number }>()
    const addCandidate = (url: string, title: string, score: number) => {
      if (!/^https?:\/\//i.test(url)) return
      const origin = originOf(url)
      if (!origin || seenOrigins.has(origin) || hiddenSet.has(origin)) return
      const existing = freq.get(origin)
      if (existing) {
        existing.score += score
      } else {
        freq.set(origin, { origin, host: hostOf(url), title: title || hostOf(url), url: origin, score })
      }
    }

    for (const h of history) addCandidate(h.url, h.title, h.visitCount || 1)
    for (const b of bookmarks.filter((item) => !item.isReadingList)) addCandidate(b.url, b.title, 4)

    const ranked = [...freq.values()].sort((a, b) => b.score - a.score)
    for (const r of ranked) {
      if (tiles.length >= 8) break
      tiles.push({
        id: r.origin,
        origin: r.origin,
        host: r.host,
        title: r.title,
        url: r.url,
        pinned: false
      })
      seenOrigins.add(r.origin)
    }

    for (const def of DEFAULT_SUGGESTED_SITES) {
      if (tiles.length >= 6) break
      if (seenOrigins.has(def.origin) || hiddenSet.has(def.origin)) continue
      tiles.push({
        id: def.id,
        origin: def.origin,
        host: def.host,
        title: def.title,
        url: def.url,
        pinned: false
      })
      seenOrigins.add(def.origin)
    }

    return tiles
  }, [bookmarks, hiddenOrigins, history, pinnedShortcuts])

  const openAddShortcut = () => {
    setEditingShortcutId(null)
    setShortcutTitle('')
    setShortcutUrl('')
    setShortcutError('')
    setShortcutModalOpen(true)
  }

  const openEditShortcut = (tile: ShortcutTileData) => {
    setEditingShortcutId(tile.id)
    setShortcutTitle(tile.title)
    setShortcutUrl(tile.url)
    setShortcutError('')
    setShortcutModalOpen(true)
  }

  const saveShortcut = (e: FormEvent) => {
    e.preventDefault()
    const parsed = normalizeShortcutUrl(shortcutUrl)
    if (!parsed) {
      setShortcutError('Enter a valid website URL (e.g. github.com)')
      return
    }
    const cleanTitle = shortcutTitle.trim() || shortHostLabel(parsed.hostname)
    const entry: PinnedShortcut = {
      id: editingShortcutId ?? `pin-${Date.now()}`,
      title: cleanTitle,
      url: parsed.href,
      origin: parsed.origin,
      host: parsed.hostname.replace(/^www\./, '')
    }

    setPinnedShortcuts((prev) => {
      const next = editingShortcutId
        ? prev.map((item) => (item.id === editingShortcutId ? entry : item))
        : [entry, ...prev.filter((item) => item.origin !== entry.origin)].slice(0, 24)
      savePinnedShortcuts(next)
      return next
    })
    setHiddenOrigins((prev) => {
      const next = prev.filter((o) => o !== entry.origin)
      saveHidden(next)
      return next
    })
    setShortcutModalOpen(false)
  }

  const pinShortcut = (tile: ShortcutTileData) => {
    const entry: PinnedShortcut = {
      id: `pin-${Date.now()}`,
      title: tile.title || shortHostLabel(tile.host),
      url: tile.url,
      origin: tile.origin,
      host: tile.host
    }
    setPinnedShortcuts((prev) => {
      const next = [entry, ...prev.filter((item) => item.origin !== entry.origin)].slice(0, 24)
      savePinnedShortcuts(next)
      return next
    })
  }

  const unpinShortcut = (id: string) => {
    setPinnedShortcuts((prev) => {
      const next = prev.filter((item) => item.id !== id)
      savePinnedShortcuts(next)
      return next
    })
  }

  const hideShortcut = (origin: string) => {
    setHiddenOrigins((prev) => {
      const next = [...new Set([...prev, origin])].slice(-200)
      saveHidden(next)
      return next
    })
  }

  const restoreShortcuts = () => {
    setHiddenOrigins([])
    saveHidden([])
  }

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(prefs.showSeconds ? { second: '2-digit' } : {}),
    hour12: !prefs.clock24h
  })
  const dateString = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  })
  const greetingText = prefs.greetingName.trim()
    ? `${greetingForHour(now.getHours())}, ${prefs.greetingName.trim()}`
    : greetingForHour(now.getHours())

  const isZen = prefs.layout === 'zen'
  const isCutout = prefs.layout === 'cutout'
  const isClassic = prefs.layout === 'classic'

  const showSuggestionsPanel =
    searchFocused && !quickAnswer && (localMatches.length > 0 || (recentSearches.length > 0 && !query.trim()))

  return (
    <div
      className={`relative flex h-full flex-col overflow-y-auto overflow-x-hidden ${
        prefs.compactMode ? 'px-3 pb-6 pt-3' : 'px-4 pb-8 pt-4'
      }`}
      style={{ backgroundColor: 'var(--kl-bg)', color: 'var(--kl-fg)' }}
    >
      {/* Background: Custom image or ambient wallpaper gradient */}
      {prefs.customBgUrl.trim() ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <img
            src={prefs.customBgUrl.trim()}
            alt=""
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              backgroundColor: 'var(--kl-bg)',
              opacity: Math.min(0.92, Math.max(0.15, prefs.bgDim / 100))
            }}
          />
        </div>
      ) : wallpaperGrad ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div
            className={`absolute -top-24 inset-x-0 h-[280px] opacity-25 blur-[90px] ${
              animationsOn ? 'transition-all duration-700' : ''
            }`}
            style={{ background: wallpaperGrad }}
          />
          <div
            className={`absolute -bottom-28 left-1/2 h-[220px] w-[420px] -translate-x-1/2 rounded-full opacity-15 blur-[100px] ${
              animationsOn ? 'transition-all duration-700' : ''
            }`}
            style={{ background: wallpaperGrad }}
          />
        </div>
      ) : null}

      <div
        className={`relative mx-auto flex w-full max-w-md flex-col ${
          prefs.compactMode ? 'gap-3' : 'gap-4'
        } ${isZen ? 'pt-6' : ''}`}
      >
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <img
              src={getAppIconSrc(settings?.appIcon)}
              alt="Kunlong"
              className="h-7 w-7 shrink-0 rounded-lg shadow"
            />
            {activeSpace && (
              <button
                type="button"
                onClick={() => onOpenSheet('tabs')}
                className="inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md active:scale-95"
                style={{
                  borderColor: 'var(--kl-border)',
                  backgroundColor: 'var(--kl-surface)'
                }}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span className="truncate">{activeSpace.name}</span>
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenSheet('privacy')}
              className="inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold backdrop-blur-md active:scale-95"
              style={{
                borderColor: 'var(--kl-border)',
                backgroundColor: 'var(--kl-surface)'
              }}
              title="Privacy Shield"
            >
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              <span className="tabular-nums">{formatCompactCount(privacyBlockedTotal)}</span>
            </button>
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md active:scale-95"
              style={{
                borderColor: 'var(--kl-border)',
                backgroundColor: 'var(--kl-surface)'
              }}
              aria-label="Customize start page"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Clock & Greeting Hero */}
        {prefs.showClockGreeting && (
          isCutout ? (
            <div className="grid grid-cols-12 gap-2">
              <div
                className="col-span-7 flex flex-col justify-center rounded-3xl border p-3.5 backdrop-blur-md"
                style={{
                  borderColor: 'var(--kl-border)',
                  backgroundColor: 'var(--kl-surface)'
                }}
              >
                <div className="text-3xl font-extrabold leading-none tracking-tight tabular-nums">
                  {timeString}
                </div>
                <p className="mt-1.5 truncate text-[11px] font-semibold uppercase tracking-wider opacity-70">
                  {greetingText}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSheet('tabs')}
                className="col-span-5 flex flex-col justify-between rounded-3xl border p-3.5 text-left backdrop-blur-md active:scale-[0.98]"
                style={{
                  borderColor: `${accent}44`,
                  backgroundColor: `${accent}18`
                }}
              >
                <Layers className="h-4 w-4" style={{ color: accent }} />
                <div>
                  <p className="text-xl font-extrabold leading-none tabular-nums">{tabs.length}</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider opacity-70">
                    Open Tabs
                  </p>
                </div>
              </button>
            </div>
          ) : (
            <div
              className={`flex flex-col ${
                isClassic || isZen ? 'items-center text-center' : 'items-start text-left'
              } ${isZen ? 'py-4' : 'py-1'}`}
            >
              <div
                className={`font-extrabold leading-none tracking-tight tabular-nums ${
                  isZen ? 'text-5xl' : prefs.compactMode ? 'text-3xl' : 'text-4xl'
                }`}
              >
                {timeString}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-70">
                <span>{greetingText}</span>
                <span>·</span>
                <span>{dateString}</span>
              </div>
            </div>
          )
        )}

        {/* Search Hub */}
        <form onSubmit={handleSubmit} className="w-full space-y-2">
          <div
            className="flex items-center gap-1.5 rounded-2xl border p-1.5 shadow-sm backdrop-blur-xl transition-all"
            style={{
              backgroundColor: 'var(--kl-surface)',
              borderColor: searchFocused ? `${accent}aa` : 'var(--kl-border)',
              boxShadow: searchFocused ? `0 0 0 1px ${accent}55` : undefined
            }}
          >
            <EngineSwitcherSheet
              activeEngine={effectiveEngine}
              defaultEngine={defaultEngine}
              open={engineOpen}
              onOpenChange={setEngineOpen}
              onSelectEngine={(id) => {
                if (detectedBang) setQuery(detectedBang.cleanQuery)
                setSessionEngine(id)
              }}
              onPinDefaultEngine={onPinDefaultEngine}
            />

            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                if (blurTimerRef.current !== undefined) {
                  window.clearTimeout(blurTimerRef.current)
                  blurTimerRef.current = undefined
                }
                setSearchFocused(true)
              }}
              onBlur={() => {
                if (blurTimerRef.current !== undefined) {
                  window.clearTimeout(blurTimerRef.current)
                }
                blurTimerRef.current = window.setTimeout(() => {
                  blurTimerRef.current = undefined
                  setSearchFocused(false)
                }, 180)
              }}
              placeholder={`Search ${engineMeta.name}, !bang, or URL…`}
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:opacity-50"
            />

            {query && (
              <>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-65 hover:opacity-100"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <button
                  type="submit"
                  className="flex h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-white active:scale-95"
                  style={{ backgroundColor: accent }}
                >
                  {looksLikeUrl ? (
                    <>
                      Open <ArrowUpRight className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Go <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </>
            )}
          </div>

          {detectedBang && (
            <div className="flex items-center gap-1.5 px-1">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: `${engineMeta.color}20`,
                  borderColor: `${engineMeta.color}55`,
                  color: engineMeta.color
                }}
              >
                <EngineBrandGlyph engineId={detectedBang.engineId} className="h-3.5 w-3.5" />
                {bangActionLabel(detectedBang.engineId)}
              </span>
            </div>
          )}

          {quickAnswer && <QuickAnswerCard answer={quickAnswer} accentColor={accent} />}

          {/* Local matches & recent searches */}
          {showSuggestionsPanel && (
            <div
              className="space-y-1 rounded-2xl border p-2 backdrop-blur-xl"
              style={{
                backgroundColor: 'var(--kl-chrome)',
                borderColor: 'var(--kl-border)'
              }}
            >
              {localMatches.length > 0 && (
                <>
                  <p className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider opacity-55">
                    Matches
                  </p>
                  {localMatches.map((match) => (
                    <button
                      key={match.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setSearchFocused(false)
                        if (match.kind === 'tab' && match.tabId) onSelectTab(match.tabId)
                        else onNavigate(match.url)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition active:scale-[0.99]"
                      style={{ backgroundColor: 'rgba(148,163,184,0.08)' }}
                    >
                      {match.kind === 'tab' ? (
                        <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                      ) : match.kind === 'bookmark' ? (
                        <Bookmark className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 shrink-0 opacity-60" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{match.title}</p>
                        <p className="truncate text-[10px] opacity-55">{match.host}</p>
                      </div>
                      <span className="shrink-0 text-[10px] capitalize opacity-50">
                        {match.kind === 'tab' ? 'Switch' : match.kind}
                      </span>
                    </button>
                  ))}
                </>
              )}

              {!query.trim() && recentSearches.length > 0 && (
                <>
                  <div className="flex items-center justify-between px-2 py-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-55">
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setRecentSearches([])
                        saveRecentSearches([])
                      }}
                      className="text-[10px] opacity-55 hover:opacity-100"
                    >
                      Clear
                    </button>
                  </div>
                  {recentSearches.slice(0, 5).map((item) => (
                    <button
                      key={`${item.query}-${item.timestamp}`}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => runSearch(item.query, item.engineId)}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition hover:opacity-100"
                      style={{ backgroundColor: 'rgba(148,163,184,0.06)' }}
                    >
                      <HistoryIcon className="h-3.5 w-3.5 shrink-0 opacity-55" />
                      <span className="min-w-0 flex-1 truncate">{item.query}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </form>

        {/* Quick Scope Engine Pills */}
        {prefs.showQuickEngines && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {QUICK_SCOPE_ENGINES.map((id) => {
              const eng = SEARCH_ENGINES[id]
              const active = id === effectiveEngine
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    const q = cleanQuery.trim()
                    if (q) runSearch(q, id)
                    else setSessionEngine(id)
                  }}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium backdrop-blur-md transition active:scale-95"
                  style={{
                    backgroundColor: active ? `${eng.color}22` : 'var(--kl-surface)',
                    borderColor: active ? `${eng.color}88` : 'var(--kl-border)'
                  }}
                >
                  <EngineBrandGlyph engineId={id} className="h-3 w-3" />
                  <span>{eng.shortName}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Shortcuts (Pinned + Frequent) */}
        {prefs.showShortcuts && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                Shortcuts
              </span>
              <div className="flex items-center gap-2">
                {hiddenOrigins.length > 0 && (
                  <button
                    type="button"
                    onClick={restoreShortcuts}
                    className="inline-flex items-center gap-1 text-[10px] font-medium opacity-70 hover:opacity-100"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    Restore ({hiddenOrigins.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setManageShortcuts((v) => !v)}
                  className="text-[10px] font-semibold"
                  style={{ color: accent }}
                >
                  {manageShortcuts ? 'Done' : 'Edit'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {shortcutTiles.slice(0, isClassic ? 6 : 8).map((tile) => (
                <div
                  key={tile.pinned ? tile.id : tile.origin}
                  className="relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-2.5 backdrop-blur-md transition active:scale-[0.97]"
                  style={{
                    backgroundColor: 'var(--kl-surface)',
                    borderColor: tile.pinned ? `${accent}55` : 'var(--kl-border)'
                  }}
                >
                  {manageShortcuts && (
                    <div className="absolute right-1 top-1 flex items-center gap-0.5">
                      {tile.pinned ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditShortcut(tile)}
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-black/35 text-white"
                            aria-label="Edit shortcut"
                          >
                            <Pencil className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => unpinShortcut(tile.id)}
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/80 text-white"
                            aria-label="Unpin shortcut"
                          >
                            <PinOff className="h-2.5 w-2.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => pinShortcut(tile)}
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-black/35 text-white"
                            aria-label="Pin shortcut"
                          >
                            <Pin className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => hideShortcut(tile.origin)}
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-black/35 text-white"
                            aria-label="Hide shortcut"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onNavigate(tile.url)}
                    className="flex w-full flex-col items-center gap-1.5"
                  >
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: 'rgba(148,163,184,0.1)',
                        borderColor: 'var(--kl-border)'
                      }}
                    >
                      <SiteIcon origin={tile.origin} host={tile.host} size={20} />
                    </span>
                    <span className="max-w-full truncate text-[11px] font-medium">
                      {tile.pinned ? tile.title : shortHostLabel(tile.host)}
                    </span>
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={openAddShortcut}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed p-2.5 text-[11px] font-medium opacity-75 transition active:scale-95"
                style={{ borderColor: 'var(--kl-border)' }}
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'rgba(148,163,184,0.12)' }}
                >
                  <Plus className="h-4 w-4" />
                </span>
                <span>Add</span>
              </button>
            </div>
          </section>
        )}

        {/* Bento Widgets (hidden in Zen minimal mode unless explicitly enabled? Keep respectful of showBento) */}
        {prefs.showBento && !isZen && (
          <StartPageBento
            spaceId={activeSpaceId ?? 'default'}
            accent={accent}
            history={history}
            tabs={tabs}
            bookmarks={bookmarks}
            notes={notes}
            onNavigate={onNavigate}
            onSelectTab={onSelectTab}
            onToggleBookmarkRead={onToggleBookmarkRead}
            onSaveNotes={onSaveNotes}
            onOpenSheet={onOpenSheet}
          />
        )}

        {/* Quick Library Actions Dock */}
        <nav
          aria-label="Quick library actions"
          className="flex items-center justify-between gap-1 rounded-2xl border p-1.5 backdrop-blur-xl"
          style={{
            backgroundColor: 'var(--kl-surface)',
            borderColor: 'var(--kl-border)'
          }}
        >
          {(
            [
              { label: 'History', icon: HistoryIcon, sheet: 'history' },
              { label: 'Bookmarks', icon: Bookmark, sheet: 'bookmarks' },
              { label: 'Notes', icon: FileText, sheet: 'notes' },
              { label: 'Privacy', icon: Shield, sheet: 'privacy' },
              { label: 'Settings', icon: Settings2, sheet: 'settings' }
            ] as const
          ).map(({ label, icon: Icon, sheet }) => (
            <button
              key={sheet}
              type="button"
              onClick={() => onOpenSheet(sheet)}
              className="flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium opacity-75 transition active:scale-95 hover:opacity-100"
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Customize Modal */}
      <CustomizeModal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        prefs={prefs}
        accent={accent}
        onUpdate={updatePref}
        onReset={resetPrefs}
      />

      {/* Add / Edit Shortcut Modal */}
      {shortcutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm"
          onClick={() => setShortcutModalOpen(false)}
        >
          <form
            onSubmit={saveShortcut}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-t-3xl border p-4 pb-8 shadow-2xl"
            style={{
              backgroundColor: 'var(--kl-chrome)',
              borderColor: 'var(--kl-border)',
              color: 'var(--kl-fg)'
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4" style={{ color: accent }} />
                <h2 className="text-sm font-bold">
                  {editingShortcutId ? 'Edit Shortcut' : 'Add Shortcut'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShortcutModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full"
                style={{ backgroundColor: 'rgba(148,163,184,0.16)' }}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={shortcutTitle}
                onChange={(e) => setShortcutTitle(e.target.value)}
                placeholder="Name (optional)"
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none placeholder:opacity-45"
                style={{
                  backgroundColor: 'rgba(148,163,184,0.08)',
                  borderColor: 'var(--kl-border)'
                }}
              />
              <input
                type="text"
                value={shortcutUrl}
                onChange={(e) => {
                  setShortcutUrl(e.target.value)
                  if (shortcutError) setShortcutError('')
                }}
                placeholder="URL (e.g. github.com)"
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none placeholder:opacity-45"
                style={{
                  backgroundColor: 'rgba(148,163,184,0.08)',
                  borderColor: shortcutError ? '#f43f5e' : 'var(--kl-border)'
                }}
                autoFocus
              />
              {shortcutError && <p className="text-xs text-rose-400">{shortcutError}</p>}
            </div>

            <button
              type="submit"
              className="w-full rounded-xl py-2.5 text-sm font-semibold text-white active:scale-[0.99]"
              style={{ backgroundColor: accent }}
            >
              {editingShortcutId ? 'Save Changes' : 'Add Shortcut'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
