import { useState } from 'react'
import { History, Search, Trash2, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

export function HistorySheet() {
  const { history, navigate, refreshHistory, deleteHistoryItem, clearHistory, setActiveSheet } =
    useMobileStore()
  const [query, setQuery] = useState('')

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold text-slate-100">History</h2>
        </div>
        <div className="flex items-center gap-1">
          {history.length > 0 && (
            <button
              onClick={() => void clearHistory('all')}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-400 active:bg-slate-800"
            >
              Clear
            </button>
          )}
          <button
            onClick={() => setActiveSheet('none')}
            className="rounded-full p-2 text-slate-400 active:bg-slate-800"
            aria-label="Close history"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="border-b border-slate-800 p-3">
        <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 ring-1 ring-slate-800">
          <Search className="h-4 w-4 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const next = e.target.value
              setQuery(next)
              void refreshHistory(next)
            }}
            placeholder="Search history..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {history.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-slate-500">
            No history entries.
          </div>
        ) : (
          <ul className="space-y-2">
            {history.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5"
              >
                <button
                  onClick={() => void navigate(entry.url)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-medium text-slate-100">{entry.title}</p>
                  <p className="truncate text-xs text-slate-400">{entry.url}</p>
                </button>
                <button
                  onClick={() => void deleteHistoryItem(entry.id)}
                  className="rounded-lg p-2 text-slate-400 active:bg-slate-800 active:text-rose-400"
                  aria-label="Delete history entry"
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
