import { invoke } from '@tauri-apps/api/core'

export interface Space {
  id: string
  userId: string
  name: string
  color: string
  icon: string
  order: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  isolated?: boolean
}

export interface Tab {
  id: string
  spaceId: string
  url: string
  title: string
  favicon?: string | null
  isPinned: boolean
  order: number
  lastVisited: string
  createdAt: string
  isAudible?: boolean
  isMuted?: boolean
  isSleeping?: boolean
  isPrivate?: boolean
  groupId?: string | null
}

export interface TabGroup {
  id: string
  spaceId: string
  parentId: string | null
  name: string
  color: string | null
  collapsed: boolean
  order: number
  openLinksInGroup: boolean
  createdAt: string
}

export interface CreateTabGroupData {
  spaceId: string
  name: string
  parentId?: string | null
  color?: string | null
}

export interface UpdateTabGroupData {
  name?: string
  color?: string | null
  collapsed?: boolean
  parentId?: string | null
  order?: number
  openLinksInGroup?: boolean
}

export interface BookmarkItem {
  id: string
  url: string
  title: string
  favicon?: string | null
  spaceId?: string
  folder?: string
  isReadingList?: boolean
  isRead?: boolean
  order?: number
  createdAt: string
}

export interface HistoryEntry {
  id: string
  url: string
  title: string
  favicon?: string | null
  visitedAt: string
  visitCount: number
  spaceId?: string
}

export interface HistoryListResult {
  entries: HistoryEntry[]
  total: number
}

export type HistoryClearRange = 'last-hour' | 'today' | 'last-7-days' | 'all'

export interface PrivacyShieldPrefs {
  adBlockerEnabled: boolean
  trackerProtection: boolean
  fingerprintResistance: boolean
  httpsOnlyMode: boolean
  dnsOverHttps: boolean
  dohProvider: string
  webrtcProtection: boolean
  globalPrivacyControl: boolean
  stripTrackingParams: boolean
  blockThirdPartyCookies: boolean
  clearCacheOnExit: boolean
  blockPings: boolean
  strictReferrer: boolean
  spoofLanguage: boolean
  blockCookieBanners: boolean
  proxyMode: string
  proxyUrl: string
  whitelistedOrigins: string[]
}

export interface PrivacyStats {
  adsBlockedTotal: number
  trackersBlockedTotal: number
  fingerprintProbesBlockedTotal: number
  httpsUpgradesTotal: number
}

export interface PrivacyEngineState {
  prefs: PrivacyShieldPrefs
  masterStatus: 'ACTIVE' | 'PARTIALLY_ACTIVE' | 'OFF' | string
  stats: PrivacyStats
}

export interface BackupCounts {
  spaces: number
  tabs: number
  bookmarks: number
  history: number
  notes: number
  hasSettings: boolean
  hasPrivacy: boolean
}

export interface ExportBackupPayload {
  version: number
  appName: string
  exportedAt: string
  categories: string[]
  counts: BackupCounts
  json: string
}

export interface ImportBackupResult {
  success: boolean
  mode: 'merge' | 'replace' | string
  counts: BackupCounts
}

export interface SavedSplitPane {
  url: string
  title: string
}

export interface SavedSplit {
  id: string
  name: string
  primary: SavedSplitPane
  secondary: SavedSplitPane
  ratio: number
  createdAt: string
}

export interface SaveSplitData {
  name: string
  primary: SavedSplitPane
  secondary: SavedSplitPane
  ratio: number
}

export interface DownloadRecord {
  id: string
  filename: string
  savePath: string
  totalBytes: number
  receivedBytes: number
  state: string
  startTime: string
  endTime?: string
  url?: string
}

export interface AddDownloadData {
  filename: string
  savePath: string
  totalBytes?: number
  receivedBytes?: number
  state?: string
  startTime?: string
  endTime?: string
  url?: string
}

export interface Settings {
  id: string
  userId: string
  defaultSearchEngine: string
  theme: string
  sidebarCollapsed: boolean
  blurLinks?: boolean
  accentColor?: string
  accentPreset?: string
  webColorScheme?: string
  smoothScrolling?: boolean
  themeAnimations?: boolean
  startPageSceneAnimations?: boolean
  browserFont?: string
  startupBehavior?: string
  startupCustomUrls?: string[]
  newTabPage?: string
  defaultZoom?: number
  autoArchiveDuration?: string
  memorySaverEnabled?: boolean
  sleepTimeoutMinutes?: number
  newTabsOnTop?: boolean
  autoMiniPlayer?: boolean
  favoritesBar?: string
  spellcheck?: boolean
  safeBrowsing?: boolean
  autoUpdate?: boolean
  searchSuggestions?: boolean
  askWhereToSave?: boolean
  language?: string
  translateTo?: string
  appIcon?: string
  shortcuts?: Record<string, string[]>
  spellcheckLanguages?: string[]
  downloadPath?: string
  openFolderOnDownload?: boolean
  tabLayout?: string
  aiModel?: string
  updatedAt: string
}

export interface CreateTabData {
  spaceId: string
  url: string
  title?: string
  favicon?: string | null
  isPinned?: boolean
  order?: number
  isPrivate?: boolean
  groupId?: string | null
}

export interface UpdateTabData {
  url?: string
  title?: string
  favicon?: string | null
  isPinned?: boolean
  order?: number
  spaceId?: string
  groupId?: string | null
}

export interface CreateSpaceData {
  name: string
  color?: string
  icon?: string
  order?: number
  initialUrl?: string
  initialTitle?: string
  isolated?: boolean
}

export interface UpdateSpaceData {
  name?: string
  color?: string
  icon?: string
  order?: number
  isActive?: boolean
  isolated?: boolean
}

export interface AddBookmarkData {
  url: string
  title: string
  favicon?: string | null
  spaceId?: string
  folder?: string
  isReadingList?: boolean
}

export interface RecordVisitData {
  url: string
  title?: string
  favicon?: string | null
  spaceId?: string
}

export interface HistoryFilterOptions {
  query?: string
  spaceId?: string
  limit?: number
  offset?: number
  startDate?: string
  endDate?: string
}

export type UpdateSettingsData = Partial<Omit<Settings, 'id' | 'userId' | 'updatedAt'>>

export interface BrowserWebviewSyncOptions {
  url: string
  x: number
  y: number
  width: number
  height: number
  visible: boolean
}

export interface MobileApi {
  app: {
    getCoreVersion: () => Promise<string>
  }
  browserWebview: {
    isSupported: () => Promise<boolean>
    sync: (options: BrowserWebviewSyncOptions) => Promise<boolean>
    reload: () => Promise<boolean>
    setVisible: (visible: boolean) => Promise<boolean>
  }
  tabs: {
    list: (spaceId: string) => Promise<Tab[]>
    create: (data: CreateTabData) => Promise<Tab>
    update: (id: string, data: UpdateTabData) => Promise<Tab>
    remove: (id: string) => Promise<boolean>
    reorder: (spaceId: string, orderedIds: string[]) => Promise<Tab[]>
  }
  groups: {
    list: (spaceId: string) => Promise<TabGroup[]>
    create: (data: CreateTabGroupData) => Promise<TabGroup>
    update: (id: string, data: UpdateTabGroupData) => Promise<TabGroup>
    remove: (id: string) => Promise<boolean>
  }
  spaces: {
    list: () => Promise<Space[]>
    create: (data: CreateSpaceData) => Promise<Space>
    update: (id: string, data: UpdateSpaceData) => Promise<Space>
    remove: (id: string) => Promise<boolean>
    setActive: (id: string) => Promise<Space>
  }
  bookmarks: {
    list: () => Promise<BookmarkItem[]>
    add: (data: AddBookmarkData) => Promise<BookmarkItem>
    delete: (id: string) => Promise<boolean>
    deleteByUrl: (url: string) => Promise<boolean>
    toggleRead: (id: string) => Promise<boolean>
    isBookmarked: (url: string) => Promise<boolean>
    update: (id: string, data: { title?: string; url?: string; folder?: string }) => Promise<BookmarkItem | null>
    folders: () => Promise<string[]>
    createFolder: (folder: string) => Promise<boolean>
    deleteFolder: (folder: string) => Promise<number>
  }
  history: {
    recordVisit: (data: RecordVisitData) => Promise<HistoryEntry | null>
    getHistory: (options?: HistoryFilterOptions) => Promise<HistoryListResult>
    searchHistory: (query: string, limit?: number) => Promise<HistoryEntry[]>
    deleteItem: (id: string) => Promise<boolean>
    deleteByUrl: (url: string) => Promise<boolean>
    clearHistory: (range?: HistoryClearRange) => Promise<boolean>
  }
  notes: {
    get: (spaceId: string) => Promise<string>
    save: (spaceId: string, content: string) => Promise<boolean>
  }
  privacy: {
    getState: () => Promise<PrivacyEngineState>
    updatePrefs: (data: Partial<PrivacyShieldPrefs>) => Promise<PrivacyEngineState>
    toggleWhitelist: (origin: string) => Promise<PrivacyEngineState>
    resetStats: () => Promise<PrivacyEngineState>
  }
  splits: {
    list: () => Promise<SavedSplit[]>
    save: (data: SaveSplitData) => Promise<SavedSplit>
    remove: (id: string) => Promise<boolean>
  }
  downloads: {
    list: () => Promise<DownloadRecord[]>
    add: (data: AddDownloadData) => Promise<DownloadRecord>
    remove: (id: string) => Promise<boolean>
    clear: () => Promise<boolean>
  }
  backup: {
    export: (categories?: string[]) => Promise<ExportBackupPayload>
    import: (rawJson: string, mode: 'merge' | 'replace') => Promise<ImportBackupResult>
  }
  settings: {
    get: () => Promise<Settings>
    update: (data: UpdateSettingsData) => Promise<Settings>
    reset: () => Promise<Settings>
  }
}

export const tauriApi: MobileApi = {
  app: {
    getCoreVersion: () => invoke<string>('core_version')
  },
  browserWebview: {
    isSupported: () => invoke<boolean>('browser_webview_supported'),
    sync: (options) => invoke<boolean>('browser_webview_sync', { ...options }),
    reload: () => invoke<boolean>('browser_webview_reload'),
    setVisible: (visible) => invoke<boolean>('browser_webview_set_visible', { visible })
  },
  tabs: {
    list: (spaceId) => invoke<Tab[]>('tabs_list', { spaceId }),
    create: (data) => invoke<Tab>('tabs_create', { data }),
    update: (id, data) => invoke<Tab>('tabs_update', { id, data }),
    remove: (id) => invoke<boolean>('tabs_remove', { id }),
    reorder: (spaceId, orderedIds) => invoke<Tab[]>('tabs_reorder', { spaceId, orderedIds })
  },
  groups: {
    list: (spaceId) => invoke<TabGroup[]>('groups_list', { spaceId }),
    create: (data) => invoke<TabGroup>('groups_create', { data }),
    update: (id, data) => invoke<TabGroup>('groups_update', { id, data }),
    remove: (id) => invoke<boolean>('groups_remove', { id })
  },
  spaces: {
    list: () => invoke<Space[]>('spaces_list'),
    create: (data) => invoke<Space>('spaces_create', { data }),
    update: (id, data) => invoke<Space>('spaces_update', { id, data }),
    remove: (id) => invoke<boolean>('spaces_remove', { id }),
    setActive: (id) => invoke<Space>('spaces_set_active', { id })
  },
  bookmarks: {
    list: () => invoke<BookmarkItem[]>('bookmarks_list'),
    add: (data) => invoke<BookmarkItem>('bookmarks_add', { data }),
    delete: (id) => invoke<boolean>('bookmarks_delete', { id }),
    deleteByUrl: (url) => invoke<boolean>('bookmarks_delete_by_url', { url }),
    toggleRead: (id) => invoke<boolean>('bookmarks_toggle_read', { id }),
    isBookmarked: (url) => invoke<boolean>('bookmarks_is_bookmarked', { url }),
    update: (id, data) => invoke<BookmarkItem | null>('bookmarks_update', { id, data }),
    folders: () => invoke<string[]>('bookmarks_folders'),
    createFolder: (folder) => invoke<boolean>('bookmarks_create_folder', { folder }),
    deleteFolder: (folder) => invoke<number>('bookmarks_delete_folder', { folder })
  },
  history: {
    recordVisit: (data) => invoke<HistoryEntry | null>('history_record_visit', { data }),
    getHistory: (options) => invoke<HistoryListResult>('history_get', { options }),
    searchHistory: (query, limit) => invoke<HistoryEntry[]>('history_search', { query, limit }),
    deleteItem: (id) => invoke<boolean>('history_delete_item', { id }),
    deleteByUrl: (url) => invoke<boolean>('history_delete_by_url', { url }),
    clearHistory: (range) => invoke<boolean>('history_clear', { range })
  },
  notes: {
    get: (spaceId) => invoke<string>('notes_get', { spaceId }),
    save: (spaceId, content) => invoke<boolean>('notes_save', { spaceId, content })
  },
  privacy: {
    getState: () => invoke<PrivacyEngineState>('privacy_get_state'),
    updatePrefs: (data) => invoke<PrivacyEngineState>('privacy_update_prefs', { data }),
    toggleWhitelist: (origin) => invoke<PrivacyEngineState>('privacy_toggle_whitelist', { origin }),
    resetStats: () => invoke<PrivacyEngineState>('privacy_reset_stats')
  },
  splits: {
    list: () => invoke<SavedSplit[]>('splits_list'),
    save: (data) => invoke<SavedSplit>('splits_save', { data }),
    remove: (id) => invoke<boolean>('splits_remove', { id })
  },
  downloads: {
    list: () => invoke<DownloadRecord[]>('downloads_list'),
    add: (data) => invoke<DownloadRecord>('downloads_add', { data }),
    remove: (id) => invoke<boolean>('downloads_remove', { id }),
    clear: () => invoke<boolean>('downloads_clear')
  },
  backup: {
    export: (categories) => invoke<ExportBackupPayload>('backup_export', { options: categories ? { categories } : undefined }),
    import: (rawJson, mode) => invoke<ImportBackupResult>('backup_import', { rawJson, mode })
  },
  settings: {
    get: () => invoke<Settings>('settings_get'),
    update: (data) => invoke<Settings>('settings_update', { data }),
    reset: () => invoke<Settings>('settings_reset')
  }
}

declare global {
  interface Window {
    api: MobileApi
  }
}

export function installTauriBridge(): void {
  if (typeof window !== 'undefined' && !window.api) {
    window.api = tauriApi
  }
}
