import { create } from 'zustand'
import {
  tauriApi,
  type BookmarkItem,
  type HistoryClearRange,
  type HistoryEntry,
  type Settings,
  type Space,
  type Tab
} from '../api/tauriBridge'

export type ActiveSheet = 'none' | 'tabs' | 'bookmarks' | 'history' | 'settings' | 'menu'

interface MobileState {
  initialized: boolean
  coreVersion: string
  spaces: Space[]
  activeSpaceId: string | null
  tabs: Tab[]
  activeTabId: string | null
  bookmarks: BookmarkItem[]
  history: HistoryEntry[]
  settings: Settings | null
  activeSheet: ActiveSheet
  navHistory: string[]
  navIndex: number

  initialize: () => Promise<void>
  setActiveSheet: (sheet: ActiveSheet) => void
  navigate: (input: string) => Promise<void>
  goBack: () => void
  goForward: () => void
  createTab: (url?: string, title?: string) => Promise<void>
  selectTab: (id: string) => void
  closeTab: (id: string) => Promise<void>
  toggleBookmarkForCurrent: () => Promise<void>
  removeBookmark: (id: string) => Promise<void>
  refreshBookmarks: () => Promise<void>
  refreshHistory: (query?: string) => Promise<void>
  deleteHistoryItem: (id: string) => Promise<void>
  clearHistory: (range?: HistoryClearRange) => Promise<void>
  updateSearchEngine: (engine: string) => Promise<void>
  updateAppIcon: (appIcon: string) => Promise<void>
}

function normalizeInputToUrl(raw: string, searchEngine: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return 'https://duckduckgo.com'
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^[^\s]+\.[^\s]+$/.test(trimmed)) return `https://${trimmed}`

  const encoded = encodeURIComponent(trimmed)
  switch (searchEngine) {
    case 'google':
      return `https://www.google.com/search?q=${encoded}`
    case 'bing':
      return `https://www.bing.com/search?q=${encoded}`
    default:
      return `https://duckduckgo.com/?q=${encoded}`
  }
}

function extractTitle(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const isTauriRuntime = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export const useMobileStore = create<MobileState>((set, get) => ({
  initialized: false,
  coreVersion: '0.1.1',
  spaces: [],
  activeSpaceId: null,
  tabs: [],
  activeTabId: null,
  bookmarks: [],
  history: [],
  settings: null,
  activeSheet: 'none',
  navHistory: [],
  navIndex: -1,

  initialize: async () => {
    if (!isTauriRuntime()) {
      const now = new Date().toISOString()
      const space: Space = {
        id: 'preview-space',
        userId: 'local-user',
        name: 'Personal',
        color: '#3b82f6',
        icon: 'globe',
        order: 0,
        isActive: true,
        createdAt: now,
        updatedAt: now
      }
      const tab: Tab = {
        id: 'preview-tab',
        spaceId: space.id,
        url: 'https://duckduckgo.com',
        title: 'DuckDuckGo',
        isPinned: false,
        order: 0,
        lastVisited: now,
        createdAt: now
      }
      set({
        initialized: true,
        spaces: [space],
        activeSpaceId: space.id,
        tabs: [tab],
        activeTabId: tab.id,
        navHistory: [tab.url],
        navIndex: 0
      })
      return
    }

    const [coreVersion, spaces, bookmarks, historyRes, settings] = await Promise.all([
      tauriApi.app.getCoreVersion(),
      tauriApi.spaces.list(),
      tauriApi.bookmarks.list(),
      tauriApi.history.getHistory({ limit: 100 }),
      tauriApi.settings.get()
    ])

    let activeSpace = spaces.find((s) => s.isActive) ?? spaces[0]
    if (!activeSpace) {
      activeSpace = await tauriApi.spaces.create({
        name: 'Personal',
        initialUrl: 'https://duckduckgo.com',
        initialTitle: 'DuckDuckGo'
      })
    }

    let tabs = await tauriApi.tabs.list(activeSpace.id)
    if (tabs.length === 0) {
      const initial = await tauriApi.tabs.create({
        spaceId: activeSpace.id,
        url: 'https://duckduckgo.com',
        title: 'DuckDuckGo'
      })
      tabs = [initial]
    }

    const activeTab = tabs[0]
    set({
      initialized: true,
      coreVersion,
      spaces: spaces.length > 0 ? spaces : [activeSpace],
      activeSpaceId: activeSpace.id,
      tabs,
      activeTabId: activeTab.id,
      bookmarks,
      history: historyRes.entries,
      settings,
      navHistory: [activeTab.url],
      navIndex: 0
    })
  },

  setActiveSheet: (activeSheet) => set({ activeSheet }),

  navigate: async (input) => {
    const { settings, activeTabId, activeSpaceId, tabs, navHistory, navIndex } = get()
    const url = normalizeInputToUrl(input, settings?.defaultSearchEngine ?? 'duckduckgo')
    const title = extractTitle(url)

    const nextNav = [...navHistory.slice(0, navIndex + 1), url]
    set({ navHistory: nextNav, navIndex: nextNav.length - 1, activeSheet: 'none' })

    if (activeTabId) {
      const updated = isTauriRuntime()
        ? await tauriApi.tabs.update(activeTabId, { url, title })
        : { ...tabs.find((t) => t.id === activeTabId)!, url, title, lastVisited: new Date().toISOString() }
      set({ tabs: tabs.map((t) => (t.id === activeTabId ? updated : t)) })
    }

    if (isTauriRuntime()) {
      await tauriApi.history.recordVisit({
        url,
        title,
        spaceId: activeSpaceId ?? undefined
      })
      const historyRes = await tauriApi.history.getHistory({ limit: 100 })
      set({ history: historyRes.entries })
    }
  },

  goBack: () => {
    const { navIndex, navHistory, activeTabId, tabs } = get()
    if (navIndex <= 0) return
    const nextIdx = navIndex - 1
    const url = navHistory[nextIdx]
    set({
      navIndex: nextIdx,
      tabs: tabs.map((t) => (t.id === activeTabId ? { ...t, url, title: extractTitle(url) } : t))
    })
  },

  goForward: () => {
    const { navIndex, navHistory, activeTabId, tabs } = get()
    if (navIndex >= navHistory.length - 1) return
    const nextIdx = navIndex + 1
    const url = navHistory[nextIdx]
    set({
      navIndex: nextIdx,
      tabs: tabs.map((t) => (t.id === activeTabId ? { ...t, url, title: extractTitle(url) } : t))
    })
  },

  createTab: async (url = 'https://duckduckgo.com', title = 'New Tab') => {
    const { activeSpaceId, tabs } = get()
    if (!activeSpaceId) return

    const created: Tab = isTauriRuntime()
      ? await tauriApi.tabs.create({ spaceId: activeSpaceId, url, title })
      : {
          id: `tab-${Date.now()}`,
          spaceId: activeSpaceId,
          url,
          title,
          isPinned: false,
          order: tabs.length,
          lastVisited: new Date().toISOString(),
          createdAt: new Date().toISOString()
        }

    set({
      tabs: [...tabs, created],
      activeTabId: created.id,
      activeSheet: 'none',
      navHistory: [created.url],
      navIndex: 0
    })
  },

  selectTab: (id) => {
    const tab = get().tabs.find((t) => t.id === id)
    if (!tab) return
    set({
      activeTabId: tab.id,
      activeSheet: 'none',
      navHistory: [tab.url],
      navIndex: 0
    })
  },

  closeTab: async (id) => {
    const { tabs, activeTabId } = get()
    if (isTauriRuntime()) {
      await tauriApi.tabs.remove(id)
    }
    const remaining = tabs.filter((t) => t.id !== id)
    if (remaining.length === 0) {
      set({ tabs: [], activeTabId: null })
      await get().createTab()
      return
    }
    const nextActiveId = activeTabId === id ? remaining[0].id : activeTabId
    const nextActiveTab = remaining.find((t) => t.id === nextActiveId)
    set({
      tabs: remaining,
      activeTabId: nextActiveId,
      navHistory: nextActiveTab ? [nextActiveTab.url] : [],
      navIndex: nextActiveTab ? 0 : -1
    })
  },

  toggleBookmarkForCurrent: async () => {
    const { tabs, activeTabId, activeSpaceId, bookmarks } = get()
    const current = tabs.find((t) => t.id === activeTabId)
    if (!current || !isTauriRuntime()) return

    const existing = bookmarks.find((b) => b.url === current.url)
    if (existing) {
      await tauriApi.bookmarks.delete(existing.id)
    } else {
      await tauriApi.bookmarks.add({
        url: current.url,
        title: current.title || extractTitle(current.url),
        spaceId: activeSpaceId ?? undefined
      })
    }
    await get().refreshBookmarks()
  },

  removeBookmark: async (id) => {
    if (isTauriRuntime()) {
      await tauriApi.bookmarks.delete(id)
      await get().refreshBookmarks()
    } else {
      set({ bookmarks: get().bookmarks.filter((b) => b.id !== id) })
    }
  },

  refreshBookmarks: async () => {
    if (!isTauriRuntime()) return
    set({ bookmarks: await tauriApi.bookmarks.list() })
  },

  refreshHistory: async (query) => {
    if (!isTauriRuntime()) return
    if (query && query.trim()) {
      set({ history: await tauriApi.history.searchHistory(query.trim(), 100) })
    } else {
      const res = await tauriApi.history.getHistory({ limit: 100 })
      set({ history: res.entries })
    }
  },

  deleteHistoryItem: async (id) => {
    if (isTauriRuntime()) {
      await tauriApi.history.deleteItem(id)
      await get().refreshHistory()
    } else {
      set({ history: get().history.filter((h) => h.id !== id) })
    }
  },

  clearHistory: async (range = 'all') => {
    if (isTauriRuntime()) {
      await tauriApi.history.clearHistory(range)
      await get().refreshHistory()
    } else {
      set({ history: [] })
    }
  },

  updateSearchEngine: async (defaultSearchEngine) => {
    if (!isTauriRuntime()) return
    const settings = await tauriApi.settings.update({ defaultSearchEngine })
    set({ settings })
  },

  updateAppIcon: async (appIcon) => {
    if (!isTauriRuntime()) {
      const prev = get().settings
      const now = new Date().toISOString()
      set({
        settings: prev
          ? { ...prev, appIcon, updatedAt: now }
          : {
              id: 'preview-settings',
              userId: 'local-user',
              defaultSearchEngine: 'duckduckgo',
              theme: 'system',
              sidebarCollapsed: false,
              appIcon,
              updatedAt: now
            }
      })
      return
    }
    const settings = await tauriApi.settings.update({ appIcon })
    set({ settings })
  }
}))
