import { create } from 'zustand'
import {
  tauriApi,
  type BookmarkItem,
  type CreateSpaceData,
  type ExportBackupPayload,
  type HistoryClearRange,
  type HistoryEntry,
  type ImportBackupResult,
  type PrivacyEngineState,
  type PrivacyShieldPrefs,
  type Settings,
  type Space,
  type Tab,
  type TabGroup,
  type UpdateSettingsData,
  type UpdateSpaceData,
  type UpdateTabGroupData
} from '../api/tauriBridge'
import {
  isStartPageUrl,
  PRIVATE_START_URL,
  resolveNavigationInput,
  START_PAGE_URL
} from '../lib/searchEngines'
import { cleanTrackingUrl } from '../lib/urlCleaner'

export type ActiveSheet =
  | 'none'
  | 'tabs'
  | 'bookmarks'
  | 'history'
  | 'notes'
  | 'privacy'
  | 'settings'
  | 'shortcuts'
  | 'pomodoro'
  | 'menu'

interface MobileState {
  initialized: boolean
  coreVersion: string
  spaces: Space[]
  activeSpaceId: string | null
  tabs: Tab[]
  groups: TabGroup[]
  activeTabId: string | null
  bookmarks: BookmarkItem[]
  bookmarkFolders: string[]
  history: HistoryEntry[]
  notes: string
  privacy: PrivacyEngineState | null
  settings: Settings | null
  activeSheet: ActiveSheet
  navHistory: string[]
  navIndex: number
  toastMessage: string | null

  initialize: (force?: boolean) => Promise<void>
  showToast: (msg: string) => void
  setActiveSheet: (sheet: ActiveSheet) => void
  navigate: (input: string) => Promise<void>
  syncExternalUrl: (url: string, finished?: boolean) => Promise<void>
  goBack: () => void
  goForward: () => void

  // Spaces
  selectSpace: (id: string) => Promise<void>
  createSpace: (data: CreateSpaceData) => Promise<void>
  updateSpace: (id: string, data: UpdateSpaceData) => Promise<void>
  removeSpace: (id: string) => Promise<void>

  // Tabs
  createTab: (url?: string, title?: string, isPrivate?: boolean) => Promise<void>
  duplicateTab: (id: string) => Promise<void>
  togglePinTab: (id: string) => Promise<void>
  selectTab: (id: string) => void
  closeTab: (id: string) => Promise<void>
  closeOtherTabs: (keepId: string) => Promise<void>
  tidyDuplicateTabs: () => Promise<number>

  // Tab Groups
  refreshGroups: (spaceId?: string) => Promise<void>
  createGroup: (data: { name: string; color?: string | null; parentId?: string | null }) => Promise<void>
  updateGroup: (id: string, data: UpdateTabGroupData) => Promise<void>
  removeGroup: (id: string) => Promise<void>
  assignTabToGroup: (tabId: string, groupId: string | null) => Promise<void>

  // Bookmarks & Reading List
  toggleBookmarkForCurrent: (isReadingList?: boolean) => Promise<void>
  addBookmark: (data: { url: string; title: string; folder?: string; isReadingList?: boolean }) => Promise<void>
  updateBookmark: (id: string, data: { title?: string; url?: string; folder?: string }) => Promise<void>
  toggleBookmarkRead: (id: string) => Promise<void>
  createBookmarkFolder: (folder: string) => Promise<void>
  deleteBookmarkFolder: (folder: string) => Promise<void>
  removeBookmark: (id: string) => Promise<void>
  refreshBookmarks: () => Promise<void>

  // History
  refreshHistory: (query?: string) => Promise<void>
  deleteHistoryItem: (id: string) => Promise<void>
  deleteHistoryByUrl: (url: string) => Promise<void>
  clearHistory: (range?: HistoryClearRange) => Promise<void>

  // Notes
  loadNotes: (spaceId?: string) => Promise<void>
  saveNotes: (content: string) => Promise<void>

  // Privacy Shield
  updatePrivacyPrefs: (data: Partial<PrivacyShieldPrefs>) => Promise<void>
  togglePrivacyWhitelist: (origin: string) => Promise<void>
  resetPrivacyStats: () => Promise<void>

  // Backup
  exportBackup: (categories?: string[]) => Promise<ExportBackupPayload | null>
  importBackup: (rawJson: string, mode: 'merge' | 'replace') => Promise<ImportBackupResult | null>

  // Settings
  updateSettings: (data: UpdateSettingsData) => Promise<void>
  resetSettings: () => Promise<void>
  updateSearchEngine: (engine: string) => Promise<void>
  updateAppIcon: (appIcon: string) => Promise<void>
}

function extractTitle(url: string): string {
  if (url === PRIVATE_START_URL) return 'Private Tab'
  if (url === START_PAGE_URL) return 'Start Page'
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function sameNormalizedUrl(a: string, b: string): boolean {
  try {
    return new URL(a).href === new URL(b).href
  } catch {
    return a === b
  }
}

const isTauriRuntime = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

const DEFAULT_PRIVACY: PrivacyEngineState = {
  masterStatus: 'ACTIVE',
  stats: {
    adsBlockedTotal: 0,
    trackersBlockedTotal: 0,
    fingerprintProbesBlockedTotal: 0,
    httpsUpgradesTotal: 0
  },
  prefs: {
    adBlockerEnabled: true,
    trackerProtection: true,
    fingerprintResistance: false,
    httpsOnlyMode: true,
    dnsOverHttps: true,
    dohProvider: 'cloudflare',
    webrtcProtection: true,
    globalPrivacyControl: true,
    stripTrackingParams: true,
    blockThirdPartyCookies: true,
    clearCacheOnExit: false,
    blockPings: true,
    strictReferrer: true,
    spoofLanguage: false,
    blockCookieBanners: true,
    proxyMode: 'off',
    proxyUrl: '',
    whitelistedOrigins: []
  }
}

const DEFAULT_SETTINGS: Settings = {
  id: 'preview-settings',
  userId: 'local-user',
  defaultSearchEngine: 'duckduckgo',
  theme: 'dark',
  sidebarCollapsed: false,
  blurLinks: false,
  accentPreset: 'kunlong-blue',
  webColorScheme: 'match-browser',
  smoothScrolling: true,
  themeAnimations: true,
  startPageSceneAnimations: true,
  browserFont: 'system',
  startupBehavior: 'previous-session',
  startupCustomUrls: [],
  newTabPage: 'start-page',
  defaultZoom: 100,
  autoArchiveDuration: 'off',
  memorySaverEnabled: true,
  sleepTimeoutMinutes: 30,
  newTabsOnTop: false,
  autoMiniPlayer: false,
  favoritesBar: 'new-tab',
  spellcheck: true,
  safeBrowsing: true,
  autoUpdate: true,
  searchSuggestions: true,
  askWhereToSave: false,
  language: 'system',
  translateTo: '',
  appIcon: 'bright-vibe',
  updatedAt: new Date().toISOString()
}

let toastTimer: number | undefined
let initPromise: Promise<void> | null = null
let pendingBackForwardIgnore: { url: string; until: number } | null = null
let localIdSeq = 0

function nextLocalId(prefix: string): string {
  localIdSeq += 1
  return `${prefix}-${Date.now()}-${localIdSeq}`
}

const NAV_IGNORE_WINDOW_MS = 1200

function setPendingIgnoreUrl(url?: string): void {
  if (!url || !/^https?:\/\//i.test(url)) {
    pendingBackForwardIgnore = null
    return
  }
  pendingBackForwardIgnore = { url, until: Date.now() + NAV_IGNORE_WINDOW_MS }
}

async function runInitialize(set: (partial: Partial<MobileState>) => void): Promise<void> {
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
      url: START_PAGE_URL,
      title: 'Start Page',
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
      settings: DEFAULT_SETTINGS,
      privacy: DEFAULT_PRIVACY,
      navHistory: [tab.url],
      navIndex: 0
    })
    return
  }

  try {
    const [coreVersion, spaces, bookmarks, bookmarkFolders, historyRes, settings, privacy] =
      await Promise.all([
        tauriApi.app.getCoreVersion().catch((err) => {
          console.warn('[init] getCoreVersion failed:', err)
          return '0.1.2'
        }),
        tauriApi.spaces.list().catch((err) => {
          console.warn('[init] spaces.list failed:', err)
          return [] as Space[]
        }),
        tauriApi.bookmarks.list().catch((err) => {
          console.warn('[init] bookmarks.list failed:', err)
          return [] as BookmarkItem[]
        }),
        tauriApi.bookmarks.folders().catch((err) => {
          console.warn('[init] bookmarks.folders failed:', err)
          return [] as string[]
        }),
        tauriApi.history.getHistory({ limit: 150 }).catch((err) => {
          console.warn('[init] history.getHistory failed:', err)
          return { entries: [] as HistoryEntry[], total: 0 }
        }),
        tauriApi.settings.get().catch((err) => {
          console.warn('[init] settings.get failed:', err)
          return DEFAULT_SETTINGS
        }),
        tauriApi.privacy.getState().catch((err) => {
          console.warn('[init] privacy.getState failed:', err)
          return DEFAULT_PRIVACY
        })
      ])

    let activeSpace = spaces.find((s) => s.isActive) ?? spaces[0]
    if (!activeSpace) {
      activeSpace = await tauriApi.spaces
        .create({
          name: 'Personal',
          initialUrl: START_PAGE_URL,
          initialTitle: 'Start Page'
        })
        .catch((err) => {
          console.warn('[init] spaces.create failed:', err)
          const now = new Date().toISOString()
          return {
            id: nextLocalId('space'),
            userId: 'local-user',
            name: 'Personal',
            color: '#3b82f6',
            icon: 'globe',
            order: 0,
            isActive: true,
            createdAt: now,
            updatedAt: now
          } satisfies Space
        })
    }

    let [tabs, groups] = await Promise.all([
      tauriApi.tabs.list(activeSpace.id).catch((err) => {
        console.warn('[init] tabs.list failed:', err)
        return [] as Tab[]
      }),
      tauriApi.groups.list(activeSpace.id).catch(() => [] as TabGroup[])
    ])
    if (tabs.length === 0) {
      const initialUrl =
        settings.newTabPage === 'command-bar' ? 'https://duckduckgo.com' : START_PAGE_URL
      const initialTitle = initialUrl === START_PAGE_URL ? 'Start Page' : 'DuckDuckGo'
      const initial = await tauriApi.tabs
        .create({
          spaceId: activeSpace.id,
          url: initialUrl,
          title: initialTitle
        })
        .catch((err) => {
          console.warn('[init] tabs.create failed:', err)
          const now = new Date().toISOString()
          return {
            id: nextLocalId('tab'),
            spaceId: activeSpace.id,
            url: initialUrl,
            title: initialTitle,
            isPinned: false,
            order: 0,
            lastVisited: now,
            createdAt: now
          } satisfies Tab
        })
      tabs = [initial]
    }

    const notes = await tauriApi.notes.get(activeSpace.id).catch(() => '')
    const activeTab = tabs[0]
    set({
      initialized: true,
      coreVersion,
      spaces: spaces.length > 0 ? spaces : [activeSpace],
      activeSpaceId: activeSpace.id,
      tabs,
      groups,
      activeTabId: activeTab.id,
      bookmarks,
      bookmarkFolders,
      history: historyRes.entries,
      notes,
      privacy,
      settings,
      navHistory: [activeTab.url],
      navIndex: 0
    })
  } catch (err) {
    console.warn('[init] unexpected failure, falling back to safe defaults:', err)
    const now = new Date().toISOString()
    const space: Space = {
      id: nextLocalId('space'),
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
      id: nextLocalId('tab'),
      spaceId: space.id,
      url: START_PAGE_URL,
      title: 'Start Page',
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
      groups: [],
      activeTabId: tab.id,
      settings: DEFAULT_SETTINGS,
      privacy: DEFAULT_PRIVACY,
      navHistory: [tab.url],
      navIndex: 0,
      toastMessage: 'Started with fallback defaults'
    })
  }
}

export const useMobileStore = create<MobileState>((set, get) => ({
  initialized: false,
  coreVersion: '0.1.2',
  spaces: [],
  activeSpaceId: null,
  tabs: [],
  groups: [],
  activeTabId: null,
  bookmarks: [],
  bookmarkFolders: [],
  history: [],
  notes: '',
  privacy: null,
  settings: null,
  activeSheet: 'none',
  navHistory: [],
  navIndex: -1,
  toastMessage: null,

  showToast: (msg) => {
    if (toastTimer) window.clearTimeout(toastTimer)
    set({ toastMessage: msg })
    toastTimer = window.setTimeout(() => {
      set({ toastMessage: null })
    }, 2400)
  },

  initialize: async (force = false) => {
    if (get().initialized && !force) return
    if (initPromise) return initPromise
    initPromise = (async () => {
      try {
        await runInitialize(set)
      } finally {
        initPromise = null
      }
    })()
    return initPromise
  },

  setActiveSheet: (activeSheet) => set({ activeSheet }),

  navigate: async (input) => {
    const { settings, privacy, activeTabId, activeSpaceId, tabs, navHistory, navIndex } = get()
    let url = resolveNavigationInput(input, settings?.defaultSearchEngine ?? 'duckduckgo')
    if (privacy?.prefs.stripTrackingParams && /^https?:\/\//i.test(url)) {
      url = cleanTrackingUrl(url)
    }
    const title = extractTitle(url)
    const activeTab = tabs.find((t) => t.id === activeTabId)
    pendingBackForwardIgnore = null

    const currentUrl = navHistory[navIndex]
    const isDuplicate = Boolean(currentUrl && sameNormalizedUrl(currentUrl, url))
    const nextNav = isDuplicate ? navHistory : [...navHistory.slice(0, navIndex + 1), url]
    const nextIdx = isDuplicate ? navIndex : nextNav.length - 1
    set({ navHistory: nextNav, navIndex: nextIdx, activeSheet: 'none' })

    if (activeTabId) {
      const updated = isTauriRuntime()
        ? await tauriApi.tabs.update(activeTabId, { url, title })
        : { ...activeTab!, url, title, lastVisited: new Date().toISOString() }
      set({ tabs: get().tabs.map((t) => (t.id === activeTabId ? updated : t)) })
    }

    // Never record private tabs or internal start page to history.
    if (isTauriRuntime() && !activeTab?.isPrivate && !isStartPageUrl(url)) {
      await tauriApi.history.recordVisit({
        url,
        title,
        spaceId: activeSpaceId ?? undefined
      })
      const historyRes = await tauriApi.history.getHistory({ limit: 150 })
      set({ history: historyRes.entries })
    }
  },

  syncExternalUrl: async (url, finished = false) => {
    if (!url || !/^https?:\/\//i.test(url)) return
    const { activeTabId, activeSpaceId, tabs, navHistory, navIndex } = get()
    const currentTab = tabs.find((t) => t.id === activeTabId)
    if (!currentTab || isStartPageUrl(currentTab.url)) return
    if (sameNormalizedUrl(currentTab.url, url)) return

    if (
      pendingBackForwardIgnore &&
      Date.now() < pendingBackForwardIgnore.until &&
      sameNormalizedUrl(pendingBackForwardIgnore.url, url)
    ) {
      return
    }
    pendingBackForwardIgnore = null

    const title = extractTitle(url)
    let nextNav = navHistory
    let nextIdx = navIndex
    if (navIndex > 0 && sameNormalizedUrl(navHistory[navIndex - 1], url)) {
      nextIdx = navIndex - 1
    } else if (navIndex < navHistory.length - 1 && sameNormalizedUrl(navHistory[navIndex + 1], url)) {
      nextIdx = navIndex + 1
    } else {
      nextNav = [...navHistory.slice(0, navIndex + 1), url]
      nextIdx = nextNav.length - 1
    }

    set({
      navHistory: nextNav,
      navIndex: nextIdx,
      tabs: tabs.map((t) => (t.id === activeTabId ? { ...t, url, title } : t))
    })

    if (isTauriRuntime() && finished && activeTabId) {
      await tauriApi.tabs.update(activeTabId, { url, title })
      if (!currentTab.isPrivate) {
        await tauriApi.history.recordVisit({
          url,
          title,
          spaceId: activeSpaceId ?? undefined
        })
        const historyRes = await tauriApi.history.getHistory({ limit: 150 })
        set({ history: historyRes.entries })
      }
    }
  },

  goBack: () => {
    const { navIndex, navHistory, activeTabId, tabs } = get()
    if (navIndex <= 0) return
    const outgoingUrl = navHistory[navIndex]
    const nextIdx = navIndex - 1
    const url = navHistory[nextIdx]
    const title = extractTitle(url)
    setPendingIgnoreUrl(outgoingUrl)
    set({
      navIndex: nextIdx,
      tabs: tabs.map((t) => (t.id === activeTabId ? { ...t, url, title } : t))
    })
    if (isTauriRuntime() && activeTabId) {
      void tauriApi.tabs.update(activeTabId, { url, title }).catch(() => {})
    }
  },

  goForward: () => {
    const { navIndex, navHistory, activeTabId, tabs } = get()
    if (navIndex >= navHistory.length - 1) return
    const outgoingUrl = navHistory[navIndex]
    const nextIdx = navIndex + 1
    const url = navHistory[nextIdx]
    const title = extractTitle(url)
    setPendingIgnoreUrl(outgoingUrl)
    set({
      navIndex: nextIdx,
      tabs: tabs.map((t) => (t.id === activeTabId ? { ...t, url, title } : t))
    })
    if (isTauriRuntime() && activeTabId) {
      void tauriApi.tabs.update(activeTabId, { url, title }).catch(() => {})
    }
  },

  // -------------------------------------------------------------------------
  // Spaces
  // -------------------------------------------------------------------------

  selectSpace: async (id) => {
    if (isTauriRuntime()) {
      await tauriApi.spaces.setActive(id)
      const [tabs, groups, notes] = await Promise.all([
        tauriApi.tabs.list(id),
        tauriApi.groups.list(id).catch(() => [] as TabGroup[]),
        tauriApi.notes.get(id).catch(() => '')
      ])
      let nextTabs = tabs
      if (nextTabs.length === 0) {
        const created = await tauriApi.tabs.create({
          spaceId: id,
          url: get().settings?.newTabPage === 'start-page' ? START_PAGE_URL : 'https://duckduckgo.com',
          title: get().settings?.newTabPage === 'start-page' ? 'Start Page' : 'DuckDuckGo'
        })
        nextTabs = [created]
      }
      set({
        spaces: get().spaces.map((s) => ({ ...s, isActive: s.id === id })),
        activeSpaceId: id,
        tabs: nextTabs,
        groups,
        activeTabId: nextTabs[0].id,
        notes,
        navHistory: [nextTabs[0].url],
        navIndex: 0
      })
    } else {
      set({
        spaces: get().spaces.map((s) => ({ ...s, isActive: s.id === id })),
        activeSpaceId: id
      })
    }
  },

  createSpace: async (data) => {
    if (!isTauriRuntime()) {
      const now = new Date().toISOString()
      const space: Space = {
        id: nextLocalId('space'),
        userId: 'local-user',
        name: data.name,
        color: data.color ?? '#3b82f6',
        icon: data.icon ?? 'globe',
        order: get().spaces.length,
        isActive: false,
        isolated: data.isolated,
        createdAt: now,
        updatedAt: now
      }
      set({ spaces: [...get().spaces, space] })
      return
    }
    const created = await tauriApi.spaces.create({
      ...data,
      initialUrl: data.initialUrl ?? START_PAGE_URL,
      initialTitle: data.initialTitle ?? 'Start Page'
    })
    set({ spaces: [...get().spaces, created] })
    await get().selectSpace(created.id)
    get().showToast(`Created space "${created.name}"`)
  },

  updateSpace: async (id, data) => {
    if (!isTauriRuntime()) {
      set({
        spaces: get().spaces.map((s) => (s.id === id ? { ...s, ...data } : s))
      })
      return
    }
    const updated = await tauriApi.spaces.update(id, data)
    set({ spaces: get().spaces.map((s) => (s.id === id ? updated : s)) })
  },

  removeSpace: async (id) => {
    const { spaces, activeSpaceId } = get()
    if (spaces.length <= 1) {
      get().showToast('Cannot delete the last space')
      return
    }
    if (isTauriRuntime()) {
      await tauriApi.spaces.remove(id)
    }
    const remaining = spaces.filter((s) => s.id !== id)
    set({ spaces: remaining })
    if (activeSpaceId === id) {
      await get().selectSpace(remaining[0].id)
    }
  },

  // -------------------------------------------------------------------------
  // Tabs
  // -------------------------------------------------------------------------

  createTab: async (url, title, isPrivate = false) => {
    const { activeSpaceId, tabs, settings } = get()
    if (!activeSpaceId) return
    const targetUrl =
      url ??
      (isPrivate
        ? PRIVATE_START_URL
        : settings?.newTabPage === 'command-bar'
          ? 'https://duckduckgo.com'
          : START_PAGE_URL)
    const targetTitle =
      title ??
      (targetUrl === PRIVATE_START_URL
        ? 'Private Tab'
        : targetUrl === START_PAGE_URL
          ? 'Start Page'
          : isPrivate
            ? 'Private Tab'
            : 'New Tab')

    const created: Tab = isTauriRuntime()
      ? await tauriApi.tabs.create({
          spaceId: activeSpaceId,
          url: targetUrl,
          title: targetTitle,
          isPrivate
        })
      : {
          id: nextLocalId('tab'),
          spaceId: activeSpaceId,
          url: targetUrl,
          title: targetTitle,
          isPinned: false,
          order: tabs.length,
          isPrivate,
          lastVisited: new Date().toISOString(),
          createdAt: new Date().toISOString()
        }

    const nextTabs = settings?.newTabsOnTop ? [created, ...tabs] : [...tabs, created]
    set({
      tabs: nextTabs,
      activeTabId: created.id,
      activeSheet: 'none',
      navHistory: [created.url],
      navIndex: 0
    })
  },

  duplicateTab: async (id) => {
    const tab = get().tabs.find((t) => t.id === id)
    if (!tab) return
    await get().createTab(tab.url, tab.title, Boolean(tab.isPrivate))
  },

  togglePinTab: async (id) => {
    const tab = get().tabs.find((t) => t.id === id)
    if (!tab) return
    const nextPinned = !tab.isPinned
    if (isTauriRuntime()) {
      const updated = await tauriApi.tabs.update(id, { isPinned: nextPinned })
      set({ tabs: get().tabs.map((t) => (t.id === id ? updated : t)) })
    } else {
      set({ tabs: get().tabs.map((t) => (t.id === id ? { ...t, isPinned: nextPinned } : t)) })
    }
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

  closeOtherTabs: async (keepId) => {
    const { tabs } = get()
    const toClose = tabs.filter((t) => t.id !== keepId && !t.isPinned)
    if (isTauriRuntime()) {
      await Promise.all(toClose.map((t) => tauriApi.tabs.remove(t.id)))
    }
    const remaining = tabs.filter((t) => t.id === keepId || t.isPinned)
    const active = remaining.find((t) => t.id === keepId) ?? remaining[0]
    set({
      tabs: remaining,
      activeTabId: active?.id ?? null,
      navHistory: active ? [active.url] : [],
      navIndex: active ? 0 : -1
    })
  },

  tidyDuplicateTabs: async () => {
    const { tabs, activeTabId } = get()
    const seen = new Set<string>()
    const toClose: Tab[] = []
    // Prioritize keeping active tab and pinned tabs first.
    const ordered = [...tabs].sort((a, b) => {
      if (a.id === activeTabId) return -1
      if (b.id === activeTabId) return 1
      return Number(b.isPinned) - Number(a.isPinned)
    })
    for (const tab of ordered) {
      if (isStartPageUrl(tab.url)) continue
      let key = tab.url
      try {
        key = new URL(tab.url).href
      } catch {
        key = tab.url
      }
      if (seen.has(key) && !tab.isPinned && tab.id !== activeTabId) {
        toClose.push(tab)
      } else {
        seen.add(key)
      }
    }
    if (toClose.length === 0) {
      get().showToast('No duplicate tabs found')
      return 0
    }
    const closeIds = new Set(toClose.map((t) => t.id))
    if (isTauriRuntime()) {
      await Promise.all(toClose.map((t) => tauriApi.tabs.remove(t.id)))
    }
    set({ tabs: tabs.filter((t) => !closeIds.has(t.id)) })
    get().showToast(`Closed ${toClose.length} duplicate tab${toClose.length === 1 ? '' : 's'}`)
    return toClose.length
  },

  // -------------------------------------------------------------------------
  // Tab Groups
  // -------------------------------------------------------------------------

  refreshGroups: async (spaceId) => {
    const id = spaceId ?? get().activeSpaceId
    if (!id || !isTauriRuntime()) return
    const groups = await tauriApi.groups.list(id).catch(() => [] as TabGroup[])
    set({ groups })
  },

  createGroup: async (data) => {
    const spaceId = get().activeSpaceId
    const name = data.name.trim()
    if (!spaceId || !name) return
    if (!isTauriRuntime()) {
      const group: TabGroup = {
        id: nextLocalId('group'),
        spaceId,
        parentId: data.parentId ?? null,
        name,
        color: data.color ?? '#6366f1',
        collapsed: false,
        order: get().groups.length,
        openLinksInGroup: false,
        createdAt: new Date().toISOString()
      }
      set({ groups: [...get().groups, group] })
      get().showToast(`Created group "${name}"`)
      return
    }
    const created = await tauriApi.groups.create({
      spaceId,
      name,
      color: data.color ?? '#6366f1',
      parentId: data.parentId ?? null
    })
    set({ groups: [...get().groups, created] })
    get().showToast(`Created group "${created.name}"`)
  },

  updateGroup: async (id, data) => {
    if (!isTauriRuntime()) {
      set({ groups: get().groups.map((g) => (g.id === id ? { ...g, ...data } : g)) })
      return
    }
    const updated = await tauriApi.groups.update(id, data)
    set({ groups: get().groups.map((g) => (g.id === id ? updated : g)) })
  },

  removeGroup: async (id) => {
    if (isTauriRuntime()) {
      await tauriApi.groups.remove(id)
    }
    set({
      groups: get().groups.filter((g) => g.id !== id),
      tabs: get().tabs.map((t) => (t.groupId === id ? { ...t, groupId: null } : t))
    })
    get().showToast('Group removed')
  },

  assignTabToGroup: async (tabId, groupId) => {
    if (!isTauriRuntime()) {
      set({ tabs: get().tabs.map((t) => (t.id === tabId ? { ...t, groupId } : t)) })
      return
    }
    const updated = await tauriApi.tabs.update(tabId, { groupId })
    set({ tabs: get().tabs.map((t) => (t.id === tabId ? updated : t)) })
  },

  // -------------------------------------------------------------------------
  // Bookmarks & Reading List
  // -------------------------------------------------------------------------

  toggleBookmarkForCurrent: async (isReadingList = false) => {
    const { tabs, activeTabId, activeSpaceId, bookmarks } = get()
    const current = tabs.find((t) => t.id === activeTabId)
    if (!current || isStartPageUrl(current.url)) {
      get().showToast('Open a webpage to bookmark it')
      return
    }

    const existing = bookmarks.find((b) => sameNormalizedUrl(b.url, current.url))
    if (!isTauriRuntime()) {
      if (existing) {
        set({ bookmarks: bookmarks.filter((b) => b.id !== existing.id) })
        get().showToast('Removed bookmark')
      } else {
        const created: BookmarkItem = {
          id: nextLocalId('bm'),
          url: current.url,
          title: current.title || extractTitle(current.url),
          spaceId: activeSpaceId ?? undefined,
          isReadingList,
          isRead: false,
          createdAt: new Date().toISOString()
        }
        set({ bookmarks: [created, ...bookmarks] })
        get().showToast(isReadingList ? 'Added to reading list' : 'Bookmarked')
      }
      return
    }

    try {
      if (existing) {
        await tauriApi.bookmarks.delete(existing.id)
        get().showToast('Removed bookmark')
      } else {
        await tauriApi.bookmarks.add({
          url: current.url,
          title: current.title || extractTitle(current.url),
          spaceId: activeSpaceId ?? undefined,
          isReadingList
        })
        get().showToast(isReadingList ? 'Added to reading list' : 'Bookmarked')
      }
      await get().refreshBookmarks()
    } catch (err) {
      console.warn('[bookmarks] toggleBookmarkForCurrent failed:', err)
      get().showToast('Failed to update bookmark')
    }
  },

  addBookmark: async (data) => {
    if (!isTauriRuntime()) return
    await tauriApi.bookmarks.add({
      ...data,
      spaceId: get().activeSpaceId ?? undefined
    })
    await get().refreshBookmarks()
  },

  updateBookmark: async (id, data) => {
    if (!isTauriRuntime()) {
      set({
        bookmarks: get().bookmarks.map((b) => (b.id === id ? { ...b, ...data } : b))
      })
      get().showToast('Bookmark updated')
      return
    }
    await tauriApi.bookmarks.update(id, data)
    await get().refreshBookmarks()
    get().showToast('Bookmark updated')
  },

  toggleBookmarkRead: async (id) => {
    if (!isTauriRuntime()) return
    await tauriApi.bookmarks.toggleRead(id)
    await get().refreshBookmarks()
  },

  createBookmarkFolder: async (folder) => {
    const trimmed = folder.trim()
    if (!trimmed || !isTauriRuntime()) return
    await tauriApi.bookmarks.createFolder(trimmed)
    await get().refreshBookmarks()
  },

  deleteBookmarkFolder: async (folder) => {
    if (!isTauriRuntime()) return
    await tauriApi.bookmarks.deleteFolder(folder)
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
    const [bookmarks, bookmarkFolders] = await Promise.all([
      tauriApi.bookmarks.list(),
      tauriApi.bookmarks.folders()
    ])
    set({ bookmarks, bookmarkFolders })
  },

  // -------------------------------------------------------------------------
  // History
  // -------------------------------------------------------------------------

  refreshHistory: async (query) => {
    if (!isTauriRuntime()) return
    if (query && query.trim()) {
      set({ history: await tauriApi.history.searchHistory(query.trim(), 150) })
    } else {
      const res = await tauriApi.history.getHistory({ limit: 150 })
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

  deleteHistoryByUrl: async (url) => {
    if (isTauriRuntime()) {
      await tauriApi.history.deleteByUrl(url)
      await get().refreshHistory()
      get().showToast('Removed URL from history')
    } else {
      set({ history: get().history.filter((h) => h.url !== url) })
    }
  },

  clearHistory: async (range = 'all') => {
    if (isTauriRuntime()) {
      await tauriApi.history.clearHistory(range)
      await get().refreshHistory()
      get().showToast('History cleared')
    } else {
      set({ history: [] })
    }
  },

  // -------------------------------------------------------------------------
  // Notes
  // -------------------------------------------------------------------------

  loadNotes: async (spaceId) => {
    const id = spaceId ?? get().activeSpaceId
    if (!id || !isTauriRuntime()) return
    const notes = await tauriApi.notes.get(id).catch(() => '')
    set({ notes })
  },

  saveNotes: async (content) => {
    const id = get().activeSpaceId
    set({ notes: content })
    if (!id || !isTauriRuntime()) return
    await tauriApi.notes.save(id, content)
  },

  // -------------------------------------------------------------------------
  // Privacy Shield
  // -------------------------------------------------------------------------

  updatePrivacyPrefs: async (data) => {
    if (!isTauriRuntime()) {
      const current = get().privacy ?? DEFAULT_PRIVACY
      set({ privacy: { ...current, prefs: { ...current.prefs, ...data } } })
      return
    }
    const privacy = await tauriApi.privacy.updatePrefs(data)
    set({ privacy })
  },

  togglePrivacyWhitelist: async (origin) => {
    if (!isTauriRuntime()) return
    const privacy = await tauriApi.privacy.toggleWhitelist(origin)
    set({ privacy })
  },

  resetPrivacyStats: async () => {
    if (!isTauriRuntime()) return
    const privacy = await tauriApi.privacy.resetStats()
    set({ privacy })
    get().showToast('Shield stats reset')
  },

  // -------------------------------------------------------------------------
  // Backup
  // -------------------------------------------------------------------------

  exportBackup: async (categories) => {
    if (!isTauriRuntime()) return null
    return await tauriApi.backup.export(categories)
  },

  importBackup: async (rawJson, mode) => {
    if (!isTauriRuntime()) return null
    const res = await tauriApi.backup.import(rawJson, mode)
    await get().initialize(true)
    get().showToast('Backup imported')
    return res
  },

  // -------------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------------

  updateSettings: async (data) => {
    if (!isTauriRuntime()) {
      const prev = get().settings ?? DEFAULT_SETTINGS
      set({ settings: { ...prev, ...data, updatedAt: new Date().toISOString() } })
      return
    }
    const settings = await tauriApi.settings.update(data)
    set({ settings })
  },

  resetSettings: async () => {
    if (!isTauriRuntime()) {
      set({ settings: { ...DEFAULT_SETTINGS, updatedAt: new Date().toISOString() } })
      get().showToast('Settings reset')
      return
    }
    const settings = await tauriApi.settings.reset()
    set({ settings })
    get().showToast('Settings reset to defaults')
  },

  updateSearchEngine: async (defaultSearchEngine) => {
    await get().updateSettings({ defaultSearchEngine })
  },

  updateAppIcon: async (appIcon) => {
    await get().updateSettings({ appIcon })
  }
}))
