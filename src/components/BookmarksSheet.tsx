import { Bookmark, Trash2, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

export function BookmarksSheet() {
  const { bookmarks, navigate, removeBookmark, setActiveSheet } = useMobileStore()

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Bookmark className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold text-slate-100">Bookmarks</h2>
        </div>
        <button
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 text-slate-400 active:bg-slate-800"
          aria-label="Close bookmarks"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {bookmarks.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center text-sm text-slate-500">
            No bookmarks yet. Tap the star in the menu to save the current page.
          </div>
        ) : (
          <ul className="space-y-2">
            {bookmarks.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5"
              >
                <button
                  onClick={() => void navigate(item.url)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-medium text-slate-100">{item.title}</p>
                  <p className="truncate text-xs text-slate-400">{item.url}</p>
                </button>
                <button
                  onClick={() => void removeBookmark(item.id)}
                  className="rounded-lg p-2 text-slate-400 active:bg-slate-800 active:text-rose-400"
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
