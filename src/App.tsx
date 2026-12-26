import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  History,
  Home,
  Keyboard,
  MoreVertical,
  RotateCw,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Star,
  Timer
} from 'lucide-react'
import { listen } from '@tauri-apps/api/event'
import { openUrl } from '@tauri-apps/plugin-opener'
import { tauriApi } from './api/tauriBridge'
import { useMobileStore } from './store/useMobileStore'
import { getAppIconSrc } from './constants/appIcons'
import { applyBrowserAppearance } from './lib/browserThemes'
import { browserFonts, resolveBrowserFont } from './lib/browserFonts'
import {
  evaluateQuickAnswer,
  isStartPageUrl,
  parseSearchBang,
  SEARCH_ENGINES,
  START_PAGE_URL
} from './lib/searchEngines'
import { cleanTrackingUrl } from './lib/urlCleaner'
import { translate } from './lib/i18n'
import { TabSwitcher } from './components/TabSwitcher'
import { BookmarksSheet } from './components/BookmarksSheet'
import { HistorySheet } from './components/HistorySheet'
import { NotesSheet } from './components/NotesSheet'
import { PrivacySheet } from './components/PrivacySheet'
import { SettingsSheet } from './components/SettingsSheet'
import { ShortcutsSheet } from './components/ShortcutsSheet'
import { PomodoroSheet } from './components/PomodoroSheet'
import { StartPage } from './components/StartPage'

interface LocalSuggestion {
  key: string
  kind: 'tab' | 'bookmark' | 'history'
  title: string
  url: string
  tabId?: string
}

export default function App() {
  const {
    initialized,
    tabs,
    activeTabId,
    bookmarks,
    history,
    settings,
    privacy,
    activeSheet,
    navIndex,
    navHistory,
    toastMessage,
    initialize,
    setActiveSheet,
    navigate,
    syncExternalUrl,
    goBack,
    goForward,
    createTab,
    selectTab,
    updateSettings,
    toggleBookmarkForCurrent,
    showToast
  } = useMobileStore()

  const activeTab = tabs.find((t) => t.id === activeTabId)
  const isStartPage = isStartPageUrl(activeTab?.url)
  const [addressInput, setAddressInput] = useState('')
  const [addressFocused, setAddressFocused] = useState(false)
  const [frameKey, setFrameKey] = useState(0)
  const [useNativeWebview, setUseNativeWebview] = useState<boolean | null>(() =>
    typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window ? null : false
  )
  const viewportRef = useRef<HTMLElement | null>(null)
  const addressInputRef = useRef<HTMLInputElement | null>(null)
  const lastSyncedRef = useRef<string>('')
  const rafSyncRef = useRef<number | null>(null)
  const t = (key: string) => translate(key, settings?.language)

  useEffect(() => {
    void initialize()
  }, [initialize])

  useEffect(() => {
    const fontFamily = browserFonts[resolveBrowserFont(settings?.browserFont)].family
    applyBrowserAppearance({
      theme: settings?.theme,
      accentPreset: settings?.accentPreset,
      browserFontFamily: fontFamily
    })
  }, [settings?.theme, settings?.accentPreset, settings?.browserFont])

  useEffect(() => {
    if (activeTab?.url) {
      setAddressInput(isStartPageUrl(activeTab.url) ? '' : activeTab.url)
    }
  }, [activeTab?.url])

  useEffect(() => {
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (iconLink) {
      iconLink.href = getAppIconSrc(settings?.appIcon)
    }
  }, [settings?.appIcon])

  useEffect(() => {
    if (useNativeWebview !== null) return
    let active = true
    void tauriApi.browserWebview
      .isSupported()
      .then((supported) => {
        if (active) setUseNativeWebview(supported)
      })
      .catch(() => {
        if (active) setUseNativeWebview(false)
      })
    return () => {
      active = false
    }
  }, [useNativeWebview])

  useEffect(() => {
    if (!useNativeWebview) return
    let unlisten: (() => void) | undefined
    void listen<{ url: string; finished: boolean }>('browser-navigation', (event) => {
      void syncExternalUrl(event.payload.url, event.payload.finished)
    }).then((fn) => {
      unlisten = fn
    })
    return () => {
      if (unlisten) unlisten()
    }
  }, [useNativeWebview, syncExternalUrl])

  const syncNativeViewport = useCallback(() => {
    if (!useNativeWebview || !initialized) return
    const el = viewportRef.current
    const canShowWebUrl = Boolean(activeTab && /^https?:\/\//i.test(activeTab.url))
    const visible = Boolean(canShowWebUrl && activeSheet === 'none' && el)
    const rect = el?.getBoundingClientRect()
    const payload = {
      url: canShowWebUrl ? activeTab!.url : 'https://duckduckgo.com',
      x: Math.round(rect?.left ?? 0),
      y: Math.round(rect?.top ?? 0),
      width: Math.max(0, Math.round(rect?.width ?? 0)),
      height: Math.max(0, Math.round(rect?.height ?? 0)),
      visible
    }
    const key = JSON.stringify(payload)
    if (lastSyncedRef.current === key) return
    lastSyncedRef.current = key

    void tauriApi.browserWebview.sync(payload).catch((err) => {
      lastSyncedRef.current = ''
      console.warn('[browserWebview] sync failed:', err)
      showToast('Browser view failed to update')
    })
  }, [useNativeWebview, initialized, activeTab?.url, activeSheet, showToast])

  const scheduleSyncNativeViewport = useCallback(() => {
    if (rafSyncRef.current !== null) return
    rafSyncRef.current = window.requestAnimationFrame(() => {
      rafSyncRef.current = null
      syncNativeViewport()
    })
  }, [syncNativeViewport])

  useEffect(() => {
    syncNativeViewport()
  }, [syncNativeViewport])

  useEffect(() => {
    if (!useNativeWebview || !initialized) return
    const el = viewportRef.current
    if (!el) return
    const observer = new ResizeObserver(() => scheduleSyncNativeViewport())
    observer.observe(el)
    window.addEventListener('resize', scheduleSyncNativeViewport)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', scheduleSyncNativeViewport)
      if (rafSyncRef.current !== null) {
        window.cancelAnimationFrame(rafSyncRef.current)
        rafSyncRef.current = null
      }
    }
  }, [useNativeWebview, initialized, scheduleSyncNativeViewport])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (e.key === 'Escape' && activeSheet !== 'none') {
        e.preventDefault()
        setActiveSheet('none')
      } else if (mod && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        setActiveSheet('none')
        addressInputRef.current?.focus()
        addressInputRef.current?.select()
      } else if (e.key === 'F5' || (mod && e.key.toLowerCase() === 'r')) {
        if (!isStartPage) {
          e.preventDefault()
          if (useNativeWebview) {
            void tauriApi.browserWebview.reload()
          } else {
            setFrameKey((k) => k + 1)
          }
        }
      } else if (mod && e.key.toLowerCase() === 't') {
        e.preventDefault()
        void createTab()
      } else if (mod && e.key === ',') {
        e.preventDefault()
        setActiveSheet('settings')
      } else if (mod && e.key === '/') {
        e.preventDefault()
        setActiveSheet(activeSheet === 'shortcuts' ? 'none' : 'shortcuts')
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault()
        goBack()
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault()
        goForward()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeSheet, setActiveSheet, isStartPage, useNativeWebview, createTab, goBack, goForward])

  const quickAnswer = useMemo(
    () => (addressFocused ? evaluateQuickAnswer(addressInput) : null),
    [addressFocused, addressInput]
  )

  const activeBang = useMemo(() => {
    if (!addressFocused) return null
    const parsed = parseSearchBang(addressInput)
    return parsed ? { ...parsed, engine: SEARCH_ENGINES[parsed.engineId] } : null
  }, [addressFocused, addressInput])

  const localSuggestions = useMemo<LocalSuggestion[]>(() => {
    if (
      !addressFocused ||
      activeTab?.isPrivate ||
      settings?.searchSuggestions === false
    ) {
      return []
    }
    const q = addressInput.trim().toLowerCase()
    if (!q || q.length < 2 || q.startsWith('http://') || q.startsWith('https://')) {
      return []
    }
    const seen = new Set<string>()
    const out: LocalSuggestion[] = []
    for (const tab of tabs) {
      if (isStartPageUrl(tab.url) || tab.id === activeTabId) continue
      if (tab.title.toLowerCase().includes(q) || tab.url.toLowerCase().includes(q)) {
        if (!seen.has(tab.url)) {
          seen.add(tab.url)
          out.push({ key: `tab-${tab.id}`, kind: 'tab', title: tab.title, url: tab.url, tabId: tab.id })
        }
      }
      if (out.length >= 2) break
    }
    for (const bm of bookmarks) {
      if (bm.title.toLowerCase().includes(q) || bm.url.toLowerCase().includes(q)) {
        if (!seen.has(bm.url)) {
          seen.add(bm.url)
          out.push({ key: `bm-${bm.id}`, kind: 'bookmark', title: bm.title, url: bm.url })
        }
      }
      if (out.length >= 4) break
    }
    for (const h of history) {
      if (h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q)) {
        if (!seen.has(h.url)) {
          seen.add(h.url)
          out.push({ key: `hist-${h.id}`, kind: 'history', title: h.title, url: h.url })
        }
      }
      if (out.length >= 6) break
    }
    return out
  }, [
    addressFocused,
    addressInput,
    activeTab?.isPrivate,
    activeTabId,
    settings?.searchSuggestions,
    tabs,
    bookmarks,
    history
  ])

  const isBookmarked = Boolean(
    activeTab && !isStartPage && bookmarks.some((b) => b.url === activeTab.url)
  )

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setAddressFocused(false)
    void navigate(addressInput)
  }

  const handleOpenExternal = () => {
    if (!activeTab?.url || isStartPage) return
    void openUrl(activeTab.url).catch(() => {
      window.open(activeTab.url, '_blank', 'noopener,noreferrer')
    })
  }

  const handleCopyCleanLink = async () => {
    if (!activeTab?.url || isStartPage) return
    const clean = cleanTrackingUrl(activeTab.url)
    await navigator.clipboard?.writeText(clean).catch(() => {})
    showToast('Clean link copied')
    setActiveSheet('none')
  }

  const handleSharePage = async () => {
    if (!activeTab?.url || isStartPage) return
    const clean = cleanTrackingUrl(activeTab.url)
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: activeTab.title || clean, url: clean })
        setActiveSheet('none')
        return
      } catch {
        // User cancelled or share unavailable — fall through to copy
      }
    }
    await navigator.clipboard?.writeText(clean).catch(() => {})
    showToast('Link copied for sharing')
    setActiveSheet('none')
  }

  if (!initialized) {
    return (
      <div
        className="flex h-dvh items-center justify-center text-sm opacity-70"
        style={{ backgroundColor: 'var(--kl-bg)', color: 'var(--kl-fg)' }}
      >
        Starting Kunlong...
      </div>
    )
  }

  return (
    <div
      className="flex h-dvh flex-col"
      style={{ backgroundColor: 'var(--kl-chrome)', color: 'var(--kl-fg)' }}
    >
      {/* Main web viewport area */}
      <main
        ref={viewportRef}
        className="relative flex-1 overflow-hidden"
        style={{ backgroundColor: 'var(--kl-bg)' }}
      >
        {activeTab ? (
          isStartPage ? (
            <StartPage />
          ) : useNativeWebview === null ? (
            <div className="flex h-full items-center justify-center text-xs opacity-60">
              Starting browser view...
            </div>
          ) : useNativeWebview ? (
            <div className="flex h-full items-center justify-center text-xs opacity-60">
              {activeSheet === 'none' ? 'Loading page...' : ''}
            </div>
          ) : (
            <iframe
              key={`${activeTab.id}-${frameKey}`}
              src={activeTab.url}
              title={activeTab.title || 'Kunlong Webview'}
              className="h-full w-full border-0 bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          )
        ) : (
          <div className="flex h-full items-center justify-center text-sm opacity-60">
            No active tab
          </div>
        )}
      </main>

      {/* Bottom mobile browser bar */}
      <footer
        className="relative z-10 border-t px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
        style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
      >
        {/* Local suggestions dropdown */}
        {localSuggestions.length > 0 && (
          <div
            className="mx-1 mb-2 overflow-hidden rounded-xl border shadow-lg"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            {localSuggestions.map((s) => (
              <button
                key={s.key}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  setAddressFocused(false)
                  if (s.kind === 'tab' && s.tabId) {
                    selectTab(s.tabId)
                  } else {
                    void navigate(s.url)
                  }
                }}
                className="flex w-full items-center gap-2.5 border-b px-3 py-2 text-left text-xs last:border-b-0"
                style={{ borderColor: 'var(--kl-border)' }}
              >
                {s.kind === 'tab' ? (
                  <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--kl-accent)' }} />
                ) : s.kind === 'bookmark' ? (
                  <Star className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                ) : (
                  <History className="h-3.5 w-3.5 shrink-0 opacity-60" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.title}</p>
                  <p className="truncate text-[10px] opacity-60">{s.url}</p>
                </div>
                <span className="shrink-0 text-[10px] uppercase opacity-40">{s.kind}</span>
              </button>
            ))}
          </div>
        )}

        {/* Quick Answer card */}
        {quickAnswer && (
          <div
            className="mx-1 mb-2 flex items-center justify-between rounded-xl border px-3 py-2 text-xs shadow-lg"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <div className="flex items-center gap-2">
              {quickAnswer.colorHex ? (
                <span
                  className="h-5 w-5 rounded border border-white/20"
                  style={{ backgroundColor: quickAnswer.colorHex }}
                />
              ) : (
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--kl-accent)' }} />
              )}
              <div>
                <span className="font-semibold">{quickAnswer.title}</span>
                <span className="ml-2 opacity-60">{quickAnswer.subtitle}</span>
              </div>
            </div>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                void navigator.clipboard?.writeText(quickAnswer.value)
                showToast('Copied')
              }}
              className="font-semibold"
              style={{ color: 'var(--kl-accent)' }}
            >
              Copy
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mb-2 flex items-center gap-1.5 px-1">
          <button
            type="button"
            onClick={() => setActiveSheet('privacy')}
            className="rounded-full p-1.5"
            aria-label="Privacy Shield"
          >
            <Shield
              className={`h-4.5 w-4.5 ${
                privacy?.masterStatus === 'ACTIVE'
                  ? 'text-emerald-400'
                  : privacy?.masterStatus === 'OFF'
                    ? 'text-rose-400'
                    : 'text-amber-400'
              }`}
            />
          </button>
          {activeBang && (
            <span
              className="shrink-0 rounded-full px-2 py-1 text-[10px] font-bold text-white"
              style={{ backgroundColor: activeBang.engine.color }}
            >
              {activeBang.engine.shortName}
            </span>
          )}
          <input
            ref={addressInputRef}
            type="text"
            value={addressInput}
            onFocus={() => setAddressFocused(true)}
            onBlur={() => setAddressFocused(false)}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder={t('Search or enter URL')}
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            className={`flex-1 rounded-full border px-3.5 py-2 text-sm outline-none placeholder:opacity-50 ${
              settings?.blurLinks && !addressFocused ? 'blur-[3px] transition' : ''
            }`}
            style={{
              borderColor: activeTab?.isPrivate ? '#a855f7' : 'var(--kl-border)',
              backgroundColor: 'var(--kl-surface)'
            }}
          />
          <button
            type="button"
            onClick={() => void toggleBookmarkForCurrent()}
            className="rounded-full p-2 opacity-80"
            aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
          >
            <Star
              className={`h-5 w-5 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`}
            />
          </button>
        </form>

        <nav className="flex items-center justify-around">
          <button
            type="button"
            onClick={goBack}
            disabled={navIndex <= 0}
            className="rounded-xl p-2 disabled:opacity-30"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goForward}
            disabled={navIndex >= navHistory.length - 1}
            className="rounded-xl p-2 disabled:opacity-30"
            aria-label="Forward"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => void navigate(START_PAGE_URL)}
            className="rounded-xl p-2"
            aria-label="Home"
          >
            <Home className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (isStartPage) return
              if (useNativeWebview) {
                void tauriApi.browserWebview.reload()
              } else {
                setFrameKey((k) => k + 1)
              }
            }}
            className="rounded-xl p-2"
            aria-label="Reload"
          >
            <RotateCw className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('tabs')}
            className="flex h-7 min-w-7 items-center justify-center rounded-lg border px-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--kl-fg)' }}
            aria-label="Tabs"
          >
            {tabs.length}
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet(activeSheet === 'menu' ? 'none' : 'menu')}
            className="rounded-xl p-2"
            aria-label="Menu"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </nav>
      </footer>

      {/* Menu popover */}
      {activeSheet === 'menu' && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-end bg-black/40 p-3 pb-28"
          onClick={() => setActiveSheet('none')}
        >
          <div
            className="max-h-[70vh] w-64 overflow-y-auto rounded-2xl border shadow-2xl"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => void createTab(undefined, undefined, true)}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <EyeOff className="h-4 w-4 text-purple-400" />
              {t('New Private Tab')}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('bookmarks')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <Bookmark className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
              {t('Bookmarks')}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('history')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <History className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
              {t('History')}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('notes')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <FileText className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
              {t('Space Notes')}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('privacy')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <Shield className="h-4 w-4 text-emerald-400" />
              {t('Privacy Shield')}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('pomodoro')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <Timer className="h-4 w-4 text-amber-400" />
              Focus Timer
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('shortcuts')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <Keyboard className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
              Shortcuts & Bangs
            </button>
            <button
              type="button"
              onClick={() => {
                void updateSettings({ blurLinks: !settings?.blurLinks })
                setActiveSheet('none')
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm"
            >
              <Eye className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
              {settings?.blurLinks ? 'Show Links' : 'Blur Links'}
            </button>
            {!isStartPage && (
              <>
                <button
                  type="button"
                  onClick={() => void handleSharePage()}
                  className="flex w-full items-center gap-3 px-4 py-3 text-sm"
                >
                  <Share2 className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
                  Share Page
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyCleanLink()}
                  className="flex w-full items-center gap-3 px-4 py-3 text-sm"
                >
                  <Copy className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
                  {t('Copy Clean Link')}
                </button>
                <button
                  type="button"
                  onClick={handleOpenExternal}
                  className="flex w-full items-center gap-3 px-4 py-3 text-sm"
                >
                  <ExternalLink className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
                  {t('Open in System Browser')}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setActiveSheet('settings')}
              className="flex w-full items-center gap-3 border-t px-4 py-3 text-sm"
              style={{ borderColor: 'var(--kl-border)' }}
            >
              <Settings className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
              {t('Settings')}
            </button>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900/95 px-4 py-2 text-xs font-medium text-white shadow-xl ring-1 ring-white/10">
          {toastMessage}
        </div>
      )}

      {activeSheet === 'tabs' && <TabSwitcher />}
      {activeSheet === 'bookmarks' && <BookmarksSheet />}
      {activeSheet === 'history' && <HistorySheet />}
      {activeSheet === 'notes' && <NotesSheet />}
      {activeSheet === 'privacy' && <PrivacySheet />}
      {activeSheet === 'shortcuts' && <ShortcutsSheet />}
      {activeSheet === 'pomodoro' && <PomodoroSheet />}
      {activeSheet === 'settings' && <SettingsSheet />}
    </div>
  )
}
