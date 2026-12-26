import { useMemo, useState } from 'react'
import { ExternalLink, History, Search, Trash2, X } from 'lucide-react'
import type { HistoryClearRange, HistoryEntry } from '../api/tauriBridge'
import { useMobileStore } from '../store/useMobileStore'

const CLEAR_RANGES: Array<{ id: HistoryClearRange; label: string }> = [
  { id: 'last-hour', label: 'Last hour' },
  { id: 'today', label: 'Today' },
  { id: 'last-7-days', label: '7 days' },
  { id: 'all', label: 'All' }
]

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime()
  if (Number.isNaN(ts)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 60) return 'just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d ago`
  return new Date(ts).toLocaleDateString()
}

function getDateGroup(iso: string): 'Today' | 'Yesterday' | 'Earlier' {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Earlier'
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterdayStart = todayStart - 86_400_000
  const ts = d.getTime()
  if (ts >= todayStart) return 'Today'
  if (ts >= yesterdayStart) return 'Yesterday'
  return 'Earlier'
}

export function HistorySheet() {
  const {
    history,
    navigate,
    createTab,
    refreshHistory,
    deleteHistoryItem,
    clearHistory,
    setActiveSheet
  } = useMobileStore()
  const [query, setQuery] = useState('')
  const [showClear, setShowClear] = useState(false)

  const grouped = useMemo(() => {
    const groups: Record<'Today' | 'Yesterday' | 'Earlier', HistoryEntry[]> = {
      Today: [],
      Yesterday: [],
      Earlier: []
    }
    for (const entry of history) {
      groups[getDateGroup(entry.visitedAt)].push(entry)
    }
    return (['Today', 'Yesterday', 'Earlier'] as const)
      .map((label) => ({ label, items: groups[label] }))
      .filter((g) => g.items.length > 0)
  }, [history])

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
          <History className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
          <h2 className="text-base font-semibold">History</h2>
        </div>
        <div className="flex items-center gap-1">
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowClear((v) => !v)}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-400"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveSheet('none')}
            className="rounded-full p-2 opacity-70"
            aria-label="Close history"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {showClear && (
        <div
          className="flex flex-wrap items-center gap-1.5 border-b px-3 py-2"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <span className="mr-1 text-[11px] opacity-60">Clear range:</span>
          {CLEAR_RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                void clearHistory(r.id)
                setShowClear(false)
              }}
              className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300"
            >
              {r.label}
            </button>
          ))}
        </div>
      )}

      <div className="border-b p-3" style={{ borderColor: 'var(--kl-border)' }}>
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-2"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <Search className="h-4 w-4 opacity-50" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const next = e.target.value
              setQuery(next)
              void refreshHistory(next)
            }}
            placeholder="Search history..."
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-50"
          />
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {history.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm opacity-60">
            No history entries.
          </div>
        ) : (
          grouped.map((section) => (
            <section key={section.label} className="space-y-2">
              <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider opacity-50">
                {section.label}
              </h3>
              <ul className="space-y-2">
                {section.items.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
                    style={{
                      borderColor: 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void navigate(entry.url)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-medium">{entry.title}</p>
                        {entry.visitCount > 1 && (
                          <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold opacity-70">
                            {entry.visitCount}×
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs opacity-60">
                        {formatRelativeTime(entry.visitedAt)} · {entry.url}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void createTab(entry.url, entry.title)}
                      className="rounded-lg p-2 opacity-60"
                      aria-label="Open in new tab"
                      title="Open in new tab"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteHistoryItem(entry.id)}
                      className="rounded-lg p-2 opacity-60 active:text-rose-400"
                      aria-label="Delete history entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  )
}
