import { FormEvent, useMemo, useState } from 'react'
import { Bookmark, Globe, Search, Shield, Sparkles } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'
import { evaluateQuickAnswer, SEARCH_ENGINES, isSearchEngineId } from '../lib/searchEngines'
import { getAppIconSrc } from '../constants/appIcons'

const QUICK_SITES = [
  { label: 'DuckDuckGo', url: 'https://duckduckgo.com' },
  { label: 'GitHub', url: 'https://github.com' },
  { label: 'Wikipedia', url: 'https://www.wikipedia.org' },
  { label: 'YouTube', url: 'https://www.youtube.com' },
  { label: 'MDN', url: 'https://developer.mozilla.org' },
  { label: 'Reddit', url: 'https://www.reddit.com' }
]

export function StartPage() {
  const { settings, spaces, activeSpaceId, bookmarks, privacy, navigate, setActiveSheet } =
    useMobileStore()
  const [query, setQuery] = useState('')
  const activeSpace = spaces.find((s) => s.id === activeSpaceId)
  const engineDef = isSearchEngineId(settings?.defaultSearchEngine)
    ? SEARCH_ENGINES[settings!.defaultSearchEngine]
    : SEARCH_ENGINES.duckduckgo

  const quickAnswer = useMemo(() => evaluateQuickAnswer(query), [query])
  const favoriteItems = bookmarks.filter((b) => !b.isReadingList).slice(0, 6)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    void navigate(query)
  }

  return (
    <div
      className="flex h-full flex-col overflow-y-auto px-5 pb-8 pt-10"
      style={{ backgroundColor: 'var(--kl-bg)', color: 'var(--kl-fg)' }}
    >
      <div className="mx-auto flex w-full max-w-md flex-col items-center">
        <img
          src={getAppIconSrc(settings?.appIcon)}
          alt="Kunlong"
          className="h-16 w-16 rounded-2xl shadow-lg"
        />
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Kunlong</h1>
        {activeSpace && (
          <button
            type="button"
            onClick={() => setActiveSheet('tabs')}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium opacity-85"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: activeSpace.color || 'var(--kl-accent)' }}
            />
            {activeSpace.name}
            {activeSpace.isolated ? ' · Isolated' : ''}
          </button>
        )}

        <form onSubmit={handleSubmit} className="mt-6 w-full">
          <div
            className="flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 shadow-sm"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <Search className="h-4 w-4 shrink-0 opacity-60" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search with ${engineDef.name} or enter URL`}
              className="w-full bg-transparent text-sm outline-none placeholder:opacity-50"
            />
          </div>

          {quickAnswer && (
            <div
              className="mt-2 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              <div className="flex items-center gap-2.5">
                {quickAnswer.colorHex ? (
                  <span
                    className="h-6 w-6 rounded-md border border-white/20"
                    style={{ backgroundColor: quickAnswer.colorHex }}
                  />
                ) : (
                  <Sparkles className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
                )}
                <div>
                  <p className="font-semibold">{quickAnswer.title}</p>
                  <p className="text-[11px] opacity-60">{quickAnswer.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void navigator.clipboard?.writeText(quickAnswer.value)}
                className="rounded-lg px-2 py-1 text-[11px] font-medium"
                style={{ color: 'var(--kl-accent)' }}
              >
                Copy
              </button>
            </div>
          )}
        </form>

        <div className="mt-6 grid w-full grid-cols-3 gap-2.5">
          {QUICK_SITES.map((site) => (
            <button
              key={site.url}
              type="button"
              onClick={() => void navigate(site.url)}
              className="flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs transition active:scale-95"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              <Globe className="h-5 w-5" style={{ color: 'var(--kl-accent)' }} />
              <span className="truncate font-medium">{site.label}</span>
            </button>
          ))}
        </div>

        {favoriteItems.length > 0 && (
          <section className="mt-6 w-full space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide opacity-60">
                <Bookmark className="h-3.5 w-3.5" /> Favorites
              </span>
              <button
                type="button"
                onClick={() => setActiveSheet('bookmarks')}
                className="text-xs font-medium"
                style={{ color: 'var(--kl-accent)' }}
              >
                See all
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {favoriteItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void navigate(item.url)}
                  className="truncate rounded-xl border px-3 py-2 text-left text-xs font-medium"
                  style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </section>
        )}

        <button
          type="button"
          onClick={() => setActiveSheet('privacy')}
          className="mt-6 flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-xs"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Shield className="h-4 w-4 text-emerald-400" />
            Privacy Shield: {privacy?.masterStatus === 'ACTIVE' ? 'Active' : privacy?.masterStatus === 'OFF' ? 'Off' : 'Partial'}
          </span>
          <span className="opacity-60">
            {(privacy?.stats.adsBlockedTotal ?? 0) + (privacy?.stats.trackersBlockedTotal ?? 0)} blocked
          </span>
        </button>
      </div>
    </div>
  )
}
