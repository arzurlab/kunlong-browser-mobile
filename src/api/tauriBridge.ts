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
  isPrivate?: boolean
  groupId?: string | null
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

export interface Settings {
  id: string
  userId: string
  defaultSearchEngine: string
  theme: string
  sidebarCollapsed: boolean
  blurLinks?: boolean
  accentPreset?: string
  webColorScheme?: string
  safeBrowsing?: boolean
  language?: string
  appIcon?: string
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

export interface UpdateSettingsData {
  defaultSearchEngine?: string
  theme?: string
  sidebarCollapsed?: boolean
  blurLinks?: boolean
  accentPreset?: string
  webColorScheme?: string
  safeBrowsing?: boolean
  language?: string
  appIcon?: string
}

export interface MobileApi {
  app: {
    getCoreVersion: () => Promise<string>
  }
  tabs: {
    list: (spaceId: string) => Promise<Tab[]>
    create: (data: CreateTabData) => Promise<Tab>
    update: (id: string, data: UpdateTabData) => Promise<Tab>
    remove: (id: string) => Promise<boolean>
    reorder: (spaceId: string, orderedIds: string[]) => Promise<Tab[]>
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
  settings: {
    get: () => Promise<Settings>
    update: (data: UpdateSettingsData) => Promise<Settings>
  }
}

/**
 * Tauri v2 bridge implementing the same `window.api` contract shape as
 * desktop `electron/preload.ts` for bookmarks, history, spaces, tabs, notes, and settings.
 */
export const tauriApi: MobileApi = {
  app: {
    getCoreVersion: () => invoke<string>('core_version')
  },
  tabs: {
    list: (spaceId) => invoke<Tab[]>('tabs_list', { spaceId }),
    create: (data) => invoke<Tab>('tabs_create', { data }),
    update: (id, data) => invoke<Tab>('tabs_update', { id, data }),
    remove: (id) => invoke<boolean>('tabs_remove', { id }),
    reorder: (spaceId, orderedIds) => invoke<Tab[]>('tabs_reorder', { spaceId, orderedIds })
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
  settings: {
    get: () => invoke<Settings>('settings_get'),
    update: (data) => invoke<Settings>('settings_update', { data })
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
