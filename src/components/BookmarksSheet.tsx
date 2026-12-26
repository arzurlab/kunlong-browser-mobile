import { useState } from 'react'
import { Bookmark, BookOpen, CheckCircle2, Circle, FolderPlus, Trash2, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

export function BookmarksSheet() {
  const {
    bookmarks,
    bookmarkFolders,
    tabs,
    activeTabId,
    navigate,
    removeBookmark,
    toggleBookmarkRead,
    addBookmark,
    createBookmarkFolder,
    setActiveSheet
  } = useMobileStore()

  const [tab, setTab] = useState<'bookmarks' | 'reading-list'>('bookmarks')
  const [selectedFolder, setSelectedFolder] = useState<string>('__all__')
  const [newFolder, setNewFolder] = useState('')
  const activeTab = tabs.find((t) => t.id === activeTabId)

  const filtered = bookmarks.filter((b) => {
    if (tab === 'reading-list') return Boolean(b.isReadingList)
    if (b.isReadingList) return false
    if (selectedFolder !== '__all__') return (b.folder ?? '') === selectedFolder
    return true
  })

  const handleCreateFolder = () => {
    if (!newFolder.trim()) return
    void createBookmarkFolder(newFolder)
    setNewFolder('')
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
          <BookOpen className="h-3.5 w-3.5" /> Reading List
        </button>
      </div>

      {tab === 'bookmarks' && (
        <div className="space-y-2 border-b px-3 py-2.5" style={{ borderColor: 'var(--kl-border)' }}>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedFolder('__all__')}
              className="shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium"
              style={{
                borderColor: selectedFolder === '__all__' ? 'var(--kl-accent)' : 'var(--kl-border)',
                backgroundColor: 'var(--kl-surface)'
              }}
            >
              All
            </button>
            {bookmarkFolders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setSelectedFolder(folder)}
                className="shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium"
                style={{
                  borderColor: selectedFolder === folder ? 'var(--kl-accent)' : 'var(--kl-border)',
                  backgroundColor: 'var(--kl-surface)'
                }}
              >
                {folder}
              </button>
            ))}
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

      {tab === 'reading-list' && activeTab && /^https?:\/\//i.test(activeTab.url) && (
        <div className="border-b p-3" style={{ borderColor: 'var(--kl-border)' }}>
          <button
            type="button"
            onClick={() =>
              void addBookmark({
                url: activeTab.url,
                title: activeTab.title || activeTab.url,
                isReadingList: true
              })
            }
            className="w-full rounded-xl py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--kl-accent)' }}
          >
            Save current page to Reading List
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-center text-sm opacity-60">
            {tab === 'reading-list'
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
                  <p className={`truncate text-sm font-medium ${item.isRead ? 'line-through opacity-50' : ''}`}>
                    {item.title}
                  </p>
                  <p className="truncate text-xs opacity-60">
                    {item.folder ? `[${item.folder}] ` : ''}
                    {item.url}
                  </p>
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
    </div>
  )
}
