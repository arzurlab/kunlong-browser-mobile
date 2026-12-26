import { FormEvent, useEffect, useState } from 'react'
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  History,
  MoreVertical,
  RotateCw,
  Settings,
  Star
} from 'lucide-react'
import { openUrl } from '@tauri-apps/plugin-opener'
import { useMobileStore } from './store/useMobileStore'
import { getAppIconSrc } from './constants/appIcons'
import { TabSwitcher } from './components/TabSwitcher'
import { BookmarksSheet } from './components/BookmarksSheet'
import { HistorySheet } from './components/HistorySheet'
import { SettingsSheet } from './components/SettingsSheet'

export default function App() {
  const {
    initialized,
    tabs,
    activeTabId,
    bookmarks,
    settings,
    activeSheet,
    navIndex,
    navHistory,
    initialize,
    setActiveSheet,
    navigate,
    goBack,
    goForward,
    toggleBookmarkForCurrent
  } = useMobileStore()

  const activeTab = tabs.find((t) => t.id === activeTabId)
  const [addressInput, setAddressInput] = useState('')
  const [frameKey, setFrameKey] = useState(0)

  useEffect(() => {
    void initialize()
  }, [initialize])

  useEffect(() => {
    if (activeTab?.url) {
      setAddressInput(activeTab.url)
    }
  }, [activeTab?.url])

  useEffect(() => {
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (iconLink) {
      iconLink.href = getAppIconSrc(settings?.appIcon)
    }
  }, [settings?.appIcon])

  const isBookmarked = Boolean(activeTab && bookmarks.some((b) => b.url === activeTab.url))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void navigate(addressInput)
  }

  const handleOpenExternal = () => {
    if (!activeTab?.url) return
    void openUrl(activeTab.url).catch(() => {
      window.open(activeTab.url, '_blank', 'noopener,noreferrer')
    })
  }

  if (!initialized) {
    return (
      <div className="flex h-dvh items-center justify-center bg-slate-950 text-sm text-slate-400">
        Starting Kunlong...
      </div>
    )
  }

  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-slate-100">
      {/* Main web viewport area */}
      <main className="relative flex-1 overflow-hidden bg-slate-900">
        {activeTab ? (
          <iframe
            key={`${activeTab.id}-${frameKey}`}
            src={activeTab.url}
            title={activeTab.title || 'Kunlong Webview'}
            className="h-full w-full border-0 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            No active tab
          </div>
        )}
      </main>

      {/* Bottom mobile browser bar */}
      <footer className="border-t border-slate-800 bg-slate-950 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        <form onSubmit={handleSubmit} className="mb-2 flex items-center gap-2 px-1">
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Search or enter URL"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            className="flex-1 rounded-full bg-slate-900 px-4 py-2 text-sm text-slate-100 placeholder-slate-500 ring-1 ring-slate-800 outline-none focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={() => void toggleBookmarkForCurrent()}
            className="rounded-full p-2 text-slate-400 active:bg-slate-800"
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
            className="rounded-xl p-2.5 text-slate-300 disabled:opacity-35 active:bg-slate-800"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goForward}
            disabled={navIndex >= navHistory.length - 1}
            className="rounded-xl p-2.5 text-slate-300 disabled:opacity-35 active:bg-slate-800"
            aria-label="Forward"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setFrameKey((k) => k + 1)}
            className="rounded-xl p-2.5 text-slate-300 active:bg-slate-800"
            aria-label="Reload"
          >
            <RotateCw className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('tabs')}
            className="flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-400 px-1.5 text-xs font-semibold text-slate-200 active:bg-slate-800"
            aria-label="Tabs"
          >
            {tabs.length}
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet(activeSheet === 'menu' ? 'none' : 'menu')}
            className="rounded-xl p-2.5 text-slate-300 active:bg-slate-800"
            aria-label="Menu"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </nav>
      </footer>

      {/* Menu popover */}
      {activeSheet === 'menu' && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-end bg-black/40 p-3 pb-24"
          onClick={() => setActiveSheet('none')}
        >
          <div
            className="w-56 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveSheet('bookmarks')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-slate-100 active:bg-slate-800"
            >
              <Bookmark className="h-4 w-4 text-blue-400" />
              Bookmarks
            </button>
            <button
              onClick={() => setActiveSheet('history')}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-slate-100 active:bg-slate-800"
            >
              <History className="h-4 w-4 text-blue-400" />
              History
            </button>
            <button
              onClick={handleOpenExternal}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-slate-100 active:bg-slate-800"
            >
              <ExternalLink className="h-4 w-4 text-blue-400" />
              Open in System Browser
            </button>
            <button
              onClick={() => setActiveSheet('settings')}
              className="flex w-full items-center gap-3 border-t border-slate-800 px-4 py-3 text-sm text-slate-100 active:bg-slate-800"
            >
              <Settings className="h-4 w-4 text-blue-400" />
              Settings
            </button>
          </div>
        </div>
      )}

      {activeSheet === 'tabs' && <TabSwitcher />}
      {activeSheet === 'bookmarks' && <BookmarksSheet />}
      {activeSheet === 'history' && <HistorySheet />}
      {activeSheet === 'settings' && <SettingsSheet />}
    </div>
  )
}
