import { FormEvent, useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Eye, EyeOff, ShieldCheck, X } from 'lucide-react'
import { useMobileStore } from '../../store/useMobileStore'
import {
  DEFAULT_ENGINE,
  evaluateQuickAnswer,
  isSearchEngineId,
  isUrl,
  parseSearchBang,
  resolveNavigationInput,
  SEARCH_ENGINES,
  type SearchEngineId
} from '../../lib/searchEngines'
import {
  bangActionLabel,
  EngineBrandGlyph,
  EngineSwitcherSheet,
  PRIVATE_SCOPE_ENGINES,
  QuickAnswerCard
} from './EngineCatalog'

const VIOLET = '#8b5cf6'

const NOT_SAVED = [
  'Browsing history',
  'Cookies and site data',
  'Logins and form entries',
  'Cache and granted permissions'
]

const STILL_VISIBLE = [
  'The websites you visit',
  'Your employer or school network',
  'Your internet provider'
]

/**
 * Private tab Start Page (kunlong://private).
 * Shows nothing from normal browsing: no history, shortcuts, notes, or recent searches.
 * Quick answers (math, units, colors) are computed 100% locally.
 */
export function PrivateStartPage() {
  const { settings, tabs, navigate, closeTab, setActiveSheet } = useMobileStore()
  const [query, setQuery] = useState('')
  const [sessionEngine, setSessionEngine] = useState<SearchEngineId | null>(null)
  const [engineOpen, setEngineOpen] = useState(false)
  const [focused, setFocused] = useState(false)

  const privateTabs = useMemo(() => tabs.filter((t) => t.isPrivate), [tabs])
  const defaultEngine: SearchEngineId = isSearchEngineId(settings?.defaultSearchEngine)
    ? settings!.defaultSearchEngine
    : DEFAULT_ENGINE

  const bang = useMemo(() => parseSearchBang(query), [query])
  const baseEngine = sessionEngine || defaultEngine
  const engine: SearchEngineId = bang ? bang.engineId : baseEngine
  const meta = SEARCH_ENGINES[engine] || SEARCH_ENGINES[DEFAULT_ENGINE]
  const cleanQuery = bang ? bang.cleanQuery : query
  const quickAnswer = useMemo(() => evaluateQuickAnswer(cleanQuery), [cleanQuery])
  const looksLikeUrl = !bang && isUrl(query.trim())

  const runSearch = (raw: string, override?: SearchEngineId) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    const targetEngine = override ?? baseEngine
    const resolved = resolveNavigationInput(trimmed, targetEngine)
    void navigate(resolved)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    runSearch(query)
  }

  const closeAllPrivate = async () => {
    for (const tab of privateTabs) {
      await closeTab(tab.id)
    }
  }

  return (
    <div
      className="relative flex h-full flex-col overflow-y-auto overflow-x-hidden px-4 pb-10 pt-8 text-zinc-100"
      style={{ backgroundColor: '#0a0812' }}
    >
      {/* Stealth violet aurora + subtle dot grid */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div
          className={`absolute -top-32 left-1/2 h-[340px] w-[520px] -translate-x-1/2 rounded-full blur-3xl opacity-30 ${
            settings?.startPageSceneAnimations ? 'transition-all duration-700' : ''
          }`}
          style={{ background: `radial-gradient(ellipse at center, ${VIOLET}, transparent 68%)` }}
        />
        <div
          className="absolute -bottom-32 -left-24 h-[280px] w-[320px] rounded-full blur-3xl opacity-15"
          style={{ background: 'radial-gradient(closest-side, #4c1d95, transparent)' }}
        />
        <div
          className="absolute right-0 top-12 h-[220px] w-[220px] rounded-full blur-3xl opacity-15"
          style={{ background: `radial-gradient(closest-side, ${meta.color}, transparent)` }}
        />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }}
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-md flex-col items-center">
        <div
          className="flex h-16 w-16 items-center justify-center rounded-2xl ring-1 ring-white/15"
          style={{
            background: `linear-gradient(135deg, ${VIOLET}, #5b21b6)`,
            boxShadow: `0 12px 40px ${VIOLET}66`
          }}
        >
          <EyeOff className="h-8 w-8 text-white" />
        </div>

        <h1 className="mt-5 text-center text-2xl font-semibold tracking-tight text-white">
          You&apos;re browsing privately
        </h1>
        <p className="mt-2 max-w-xs text-center text-xs leading-relaxed text-zinc-400">
          Nothing from this tab is saved. No history, shortcuts, notes, or search suggestions are used here.
        </p>

        {/* Search box */}
        <form onSubmit={handleSubmit} className="mt-6 w-full space-y-2.5">
          <div
            className="flex items-center gap-2 rounded-2xl border p-1.5 backdrop-blur-xl transition-all"
            style={{
              backgroundColor: 'rgba(19, 16, 31, 0.92)',
              borderColor: focused ? `${VIOLET}aa` : 'rgba(139,92,246,0.3)',
              boxShadow: focused
                ? `0 0 0 1px ${VIOLET}66, 0 12px 32px -12px rgba(139,92,246,0.5)`
                : '0 8px 24px -12px rgba(139,92,246,0.35)'
            }}
          >
            <EngineSwitcherSheet
              variant="private"
              activeEngine={engine}
              defaultEngine={defaultEngine}
              open={engineOpen}
              onOpenChange={setEngineOpen}
              onSelectEngine={(id) => {
                if (bang) setQuery(bang.cleanQuery)
                setSessionEngine(id)
              }}
            />

            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={`Search privately with ${meta.name}…`}
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
            />

            {query && (
              <>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <button
                  type="submit"
                  className="flex h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-white active:scale-95"
                  style={{ background: `linear-gradient(135deg, ${VIOLET}, #6d28d9)` }}
                >
                  {looksLikeUrl ? (
                    <>
                      Open <ArrowUpRight className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Go <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </>
            )}
          </div>

          {bang && (
            <div className="flex items-center gap-1.5 px-1">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: `${meta.color}22`,
                  borderColor: `${meta.color}55`,
                  color: meta.color
                }}
              >
                <EngineBrandGlyph engineId={bang.engineId} className="h-3.5 w-3.5" />
                {bangActionLabel(bang.engineId)}
              </span>
            </div>
          )}

          {quickAnswer && (
            <QuickAnswerCard answer={quickAnswer} variant="private" accentColor={VIOLET} />
          )}
        </form>

        {/* Quick scope pills */}
        <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-1.5">
          {PRIVATE_SCOPE_ENGINES.map((id) => {
            const eng = SEARCH_ENGINES[id]
            const active = id === engine
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  const q = cleanQuery.trim()
                  if (q) runSearch(q, id)
                  else setSessionEngine(id)
                }}
                className="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition active:scale-95"
                style={{
                  backgroundColor: active ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.04)',
                  borderColor: active ? `${eng.color}88` : 'rgba(255,255,255,0.1)',
                  color: active ? '#f4f4f5' : '#a1a1aa'
                }}
              >
                <EngineBrandGlyph engineId={id} className="h-3 w-3" />
                {eng.shortName}
              </button>
            )
          })}
        </div>

        {/* Info cards */}
        <div className="mt-6 grid w-full grid-cols-1 gap-3">
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
            <h2 className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
              Not saved after you close
            </h2>
            <ul className="space-y-2">
              {NOT_SAVED.map((item) => (
                <li key={item} className="flex items-center gap-2 text-xs text-zinc-300">
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
            <h2 className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Can still see your activity
            </h2>
            <ul className="space-y-2">
              {STILL_VISIBLE.map((item) => (
                <li key={item} className="flex items-center gap-2 text-xs text-zinc-300">
                  <Eye className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  {item}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setActiveSheet('privacy')}
              className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-violet-300 hover:text-violet-200"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Open Privacy Shield settings
            </button>
          </section>
        </div>

        {/* Footer pill */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400" />
            {privateTabs.length} private tab{privateTabs.length === 1 ? '' : 's'}
          </span>
          <span>·</span>
          <span>Local-only answers</span>
          {privateTabs.length > 0 && (
            <>
              <span>·</span>
              <button
                type="button"
                onClick={() => void closeAllPrivate()}
                className="inline-flex items-center gap-1 font-medium text-rose-300 hover:text-rose-200"
              >
                <X className="h-3 w-3" /> Close all
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
