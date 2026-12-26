import { useMemo, useState } from 'react'
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Circle,
  Edit3,
  FolderPlus,
  Search,
  Trash2,
  X
} from 'lucide-react'
import type { BookmarkItem } from '../api/tauriBridge'
import { isStartPageUrl } from '../lib/searchEngines'
import { useMobileStore } from '../store/useMobileStore'

export function BookmarksSheet() {
  const {
    bookmarks,
    bookmarkFolders,
    tabs,
    activeTabId,
    navigate,
    removeBookmark,
    updateBookmark,
    toggleBookmarkRead,
    addBookmark,
    createBookmarkFolder,
    deleteBookmarkFolder,
    setActiveSheet
  } = useMobileStore()

  const [tab, setTab] = useState<'bookmarks' | 'reading-list'>('bookmarks')
  const [selectedFolder, setSelectedFolder] = useState<string>('__all__')
  const [newFolder, setNewFolder] = useState('')
  const [query, setQuery] = useState('')

  const [editing, setEditing] = useState<BookmarkItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editUrl, setEditUrl] = useState('')
  const [editFolder, setEditFolder] = useState('')

  const activeTab = tabs.find((t) => t.id === activeTabId)
  const canSaveCurrent = Boolean(
    activeTab && !isStartPageUrl(activeTab.url) && /^https?:\/\//i.test(activeTab.url)
  )

  const unreadCount = useMemo(
    () => bookmarks.filter((b) => b.isReadingList && !b.isRead).length,
    [bookmarks]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return bookmarks.filter((b) => {
      if (tab === 'reading-list') {
        if (!b.isReadingList) return false
      } else {
        if (b.isReadingList) return false
        if (selectedFolder !== '__all__' && (b.folder ?? '') !== selectedFolder) return false
      }
      if (!q) return true
      return (
        b.title.toLowerCase().includes(q) ||
        b.url.toLowerCase().includes(q) ||
        (b.folder ?? '').toLowerCase().includes(q)
      )
    })
  }, [bookmarks, tab, selectedFolder, query])

  const handleCreateFolder = () => {
    if (!newFolder.trim()) return
    void createBookmarkFolder(newFolder)
    setNewFolder('')
  }

  const startEdit = (item: BookmarkItem) => {
    setEditing(item)
    setEditTitle(item.title)
    setEditUrl(item.url)
    setEditFolder(item.folder ?? '')
  }

  const handleSaveEdit = async () => {
    if (!editing || !editUrl.trim()) return
    await updateBookmark(editing.id, {
      title: editTitle.trim() || editUrl.trim(),
      url: editUrl.trim(),
      folder: editFolder.trim() || undefined
    })
    setEditing(null)
  }

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col backdrop-blur-md"
      style={{ backgroundColor: 'var(--kl-bg)', color: 'var(--kl-fg)' }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
      >
        <div className="flex items-center gap-2">
          <Bookmark className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
          <h2 className="text-base font-semibold">Bookmarks & Reading List</h2>
        </div>
        <button
          type="button"
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 opacity-70"
          aria-label="Close bookmarks"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex gap-2 border-b p-3" style={{ borderColor: 'var(--kl-border)' }}>
        <button
          type="button"
          onClick={() => setTab('bookmarks')}
          className="flex-1 rounded-xl py-2 text-xs font-semibold"
          style={{
            backgroundColor: tab === 'bookmarks' ? 'var(--kl-accent)' : 'var(--kl-surface)',
            color: tab === 'bookmarks' ? '#ffffff' : 'var(--kl-fg)'
          }}
        >
          Bookmarks
        </button>
        <button
          type="button"
          onClick={() => setTab('reading-list')}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
          style={{
            backgroundColor: tab === 'reading-list' ? 'var(--kl-accent)' : 'var(--kl-surface)',
            color: tab === 'reading-list' ? '#ffffff' : 'var(--kl-fg)'
          }}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Reading List
          {unreadCount > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Search bar */}
      <div className="border-b px-3 py-2" style={{ borderColor: 'var(--kl-border)' }}>
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-1.5"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <Search className="h-3.5 w-3.5 opacity-50" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tab === 'reading-list' ? 'reading list' : 'bookmarks'}...`}
            className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
          />
        </div>
      </div>

      {tab === 'bookmarks' && (
        <div className="space-y-2 border-b px-3 py-2.5" style={{ borderColor: 'var(--kl-border)' }}>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedFolder('__all__')}
              className="shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium"
              style={{
                borderColor:
                  selectedFolder === '__all__' ? 'var(--kl-accent)' : 'var(--kl-border)',
                backgroundColor: 'var(--kl-surface)'
              }}
            >
              All
            </button>
            {bookmarkFolders.map((folder) => {
              const active = selectedFolder === folder
              return (
                <div key={folder} className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => setSelectedFolder(folder)}
                    className="rounded-full border px-3 py-1 text-[11px] font-medium"
                    style={{
                      borderColor: active ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {folder}
                  </button>
                  {active && (
                    <button
                      type="button"
                      onClick={() => {
                        void deleteBookmarkFolder(folder)
                        setSelectedFolder('__all__')
                      }}
                      className="ml-0.5 rounded-full p-1 text-rose-400 opacity-75"
                      aria-label={`Delete folder ${folder}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              placeholder="New folder..."
              className="flex-1 rounded-xl border bg-transparent px-3 py-1.5 text-xs outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <button
              type="button"
              onClick={handleCreateFolder}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--kl-accent)' }}
            >
              <FolderPlus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </div>
      )}

      {canSaveCurrent && activeTab && (
        <div className="border-b px-3 py-2" style={{ borderColor: 'var(--kl-border)' }}>
          <button
            type="button"
            onClick={() =>
              void addBookmark({
                url: activeTab.url,
                title: activeTab.title || activeTab.url,
                folder:
                  tab === 'bookmarks' && selectedFolder !== '__all__'
                    ? selectedFolder
                    : undefined,
                isReadingList: tab === 'reading-list'
              })
            }
            className="w-full rounded-xl py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--kl-accent)' }}
          >
            {tab === 'reading-list'
              ? 'Save current page to Reading List'
              : 'Bookmark current page'}
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-center text-sm opacity-60">
            {query.trim()
              ? `No matches for "${query}".`
              : tab === 'reading-list'
                ? 'No items in your reading list yet.'
                : 'No bookmarks yet. Tap the star icon to save a page.'}
          </div>
        ) : (
          <ul className="space-y-2">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                {tab === 'reading-list' && (
                  <button
                    type="button"
                    onClick={() => void toggleBookmarkRead(item.id)}
                    className="shrink-0 opacity-80"
                    aria-label={item.isRead ? 'Mark unread' : 'Mark read'}
                  >
                    {item.isRead ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 opacity-50" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void navigate(item.url)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p
                    className={`truncate text-sm font-medium ${item.isRead ? 'line-through opacity-50' : ''}`}
                  >
                    {item.title}
                  </p>
                  <p className="truncate text-xs opacity-60">
                    {item.folder ? `[${item.folder}] ` : ''}
                    {item.url}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="rounded-lg p-2 opacity-60"
                  aria-label="Edit bookmark"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void removeBookmark(item.id)}
                  className="rounded-lg p-2 opacity-60 active:text-rose-400"
                  aria-label="Delete bookmark"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Edit bookmark modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-md space-y-3 rounded-2xl border p-4 shadow-2xl"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Edit Bookmark</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full p-1 opacity-70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Title"
              className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <input
              type="url"
              value={editUrl}
              onChange={(e) => setEditUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <input
              type="text"
              value={editFolder}
              onChange={(e) => setEditFolder(e.target.value)}
              list="bookmark-folder-options"
              placeholder="Folder (optional)"
              className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <datalist id="bookmark-folder-options">
              {bookmarkFolders.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border px-4 py-2 text-xs font-medium opacity-80"
                style={{ borderColor: 'var(--kl-border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSaveEdit()}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--kl-accent)' }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
