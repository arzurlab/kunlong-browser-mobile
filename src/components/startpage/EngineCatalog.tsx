import { useState } from 'react'
import {
  Calculator,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Globe,
  Palette,
  Pin,
  Scale,
  Sparkles,
  X
} from 'lucide-react'
import {
  DEFAULT_ENGINE,
  SEARCH_ENGINES,
  type QuickAnswer,
  type SearchEngineId
} from '../../lib/searchEngines'

export const QUICK_SCOPE_ENGINES: SearchEngineId[] = [
  'duckduckgo',
  'google',
  'brave',
  'startpage',
  'ecosia',
  'bing'
]

export const PRIVATE_SCOPE_ENGINES: SearchEngineId[] = [
  'duckduckgo',
  'startpage',
  'brave',
  'ecosia',
  'google',
  'bing'
]

export function bangActionLabel(engineId: SearchEngineId): string {
  const meta = SEARCH_ENGINES[engineId] || SEARCH_ENGINES[DEFAULT_ENGINE]
  return `Searching ${meta.name}`
}

export function EngineBrandGlyph({
  engineId,
  className = 'h-4 w-4',
  color
}: {
  engineId: SearchEngineId
  className?: string
  color?: string
}) {
  const brandColor = color || SEARCH_ENGINES[engineId]?.color || '#6366f1'

  switch (engineId) {
    case 'duckduckgo':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <circle cx="12" cy="12" r="10" fill={brandColor} />
          <path
            d="M10.8 6.4c-2.2 0-3.7 1.6-3.7 3.8 0 1.4.5 2.7 1.1 3.9.5 1 .7 2 .6 3.1 1.4.5 3 .5 4.4.1-.2-1.1-.1-2 .5-2.8 1.5-.1 3.4-.6 3.9-1.6.3-.6-.2-1.1-1-1.3.7-.3 1.2-.8 1.1-1.3-.1-.5-.8-.7-1.9-.7-.4 0-.9.1-1.3.2-.4-2-1.8-3.4-3.7-3.4Z"
            fill="#fff"
          />
          <circle cx="11.6" cy="9.4" r="0.95" fill={brandColor} />
          <path d="M9.8 16.9l2.1 1.3 2-1.3-2 .4-2.1-.4Z" fill="#FED304" />
        </svg>
      )
    case 'google':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <path
            d="M21.6 12.23c0-.72-.06-1.4-.19-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.89-1.74 2.98-4.3 2.98-7.35Z"
            fill="#4285F4"
          />
          <path
            d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.24-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.58A9.99 9.99 0 0 0 12 22Z"
            fill="#34A853"
          />
          <path
            d="M6.41 13.92A6.01 6.01 0 0 1 6.1 12c0-.67.11-1.31.31-1.92V7.5H3.07A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.07 4.5l3.34-2.58Z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.96c1.47 0 2.78.5 3.82 1.5l2.86-2.86C16.95 2.99 14.7 2 12 2A9.99 9.99 0 0 0 3.07 7.5l3.34 2.58C7.2 7.72 9.4 5.96 12 5.96Z"
            fill="#EA4335"
          />
        </svg>
      )
    case 'bing':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <path
            d="M5.5 3.5L9.5 5v11.2l5.8-3.3-2.7-1.3-1.6-3.9 8 2.8v4.3L9.5 20.5l-4-2.2V3.5Z"
            fill={brandColor}
          />
        </svg>
      )
    case 'brave':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <path
            d="M12 2.5 5.4 5.2 4 9.7l1.8 7.5L12 21.5l6.2-4.3L20 9.7l-1.4-4.5L12 2.5Z"
            fill={brandColor}
          />
          <path
            d="M9.1 8.6h5.8l1.1 2.2-1.8 2.1-.9 2.9L12 17l-1.3-1.2-.9-2.9L8 10.8l1.1-2.2Z"
            fill="#fff"
          />
          <path d="M10.7 11.4h2.6L12 13.3l-1.3-1.9Z" fill={brandColor} />
        </svg>
      )
    case 'ecosia':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <circle
            cx="12"
            cy="12"
            r="9.8"
            fill={brandColor}
            fillOpacity="0.18"
            stroke={brandColor}
            strokeWidth="1.6"
          />
          <path
            d="M12 18.5v-5.2M12 14.5l-2-1.8M12 13c-2.6 0-4.5-1.7-4.5-4.1 0-2.1 1.8-3.8 4.5-4.4 2.7.6 4.5 2.3 4.5 4.4 0 2.4-1.9 4.1-4.5 4.1Z"
            stroke={brandColor}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'startpage':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill={brandColor} />
          <circle cx="11.3" cy="11.3" r="4.1" stroke="#fff" strokeWidth="2" />
          <path d="M14.4 14.4 17.6 17.6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    default:
      return <Globe className={className} style={{ color: brandColor }} />
  }
}

export function EngineSwitcherSheet({
  activeEngine,
  defaultEngine,
  open,
  onOpenChange,
  onSelectEngine,
  onPinDefaultEngine,
  variant = 'default'
}: {
  activeEngine: SearchEngineId
  defaultEngine: SearchEngineId
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectEngine: (id: SearchEngineId) => void
  onPinDefaultEngine?: (id: SearchEngineId) => void
  variant?: 'default' | 'private'
}) {
  const activeMeta = SEARCH_ENGINES[activeEngine] || SEARCH_ENGINES[DEFAULT_ENGINE]
  const isPrivate = variant === 'private'
  const engineIds = isPrivate ? PRIVATE_SCOPE_ENGINES : QUICK_SCOPE_ENGINES

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition active:scale-95"
        style={
          isPrivate
            ? {
                backgroundColor: 'rgba(255,255,255,0.08)',
                borderColor: 'rgba(255,255,255,0.12)',
                color: '#f4f4f5'
              }
            : {
                backgroundColor: 'rgba(148,163,184,0.12)',
                borderColor: 'var(--kl-border)',
                color: 'var(--kl-fg)'
              }
        }
        aria-label={`Search engine: ${activeMeta.name}`}
      >
        <EngineBrandGlyph engineId={activeEngine} className="h-4 w-4 shrink-0" />
        <span className="max-w-[56px] truncate">{activeMeta.shortName}</span>
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm"
          onClick={() => onOpenChange(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border p-4 pb-6 shadow-2xl"
            style={
              isPrivate
                ? {
                    backgroundColor: '#141022',
                    borderColor: 'rgba(139,92,246,0.35)',
                    color: '#f4f4f5'
                  }
                : {
                    backgroundColor: 'var(--kl-chrome)',
                    borderColor: 'var(--kl-border)',
                    color: 'var(--kl-fg)'
                  }
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 opacity-70" />
                <span className="text-xs font-bold uppercase tracking-wider opacity-80">
                  Search Engines
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full opacity-70 hover:opacity-100"
                style={{ backgroundColor: 'rgba(148,163,184,0.14)' }}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {engineIds.map((engineId) => {
                const eng = SEARCH_ENGINES[engineId]
                const isSelected = engineId === activeEngine
                const isDefault = engineId === defaultEngine
                return (
                  <div
                    key={engineId}
                    className="flex items-center gap-2 rounded-2xl border px-3 py-2.5 transition"
                    style={{
                      borderColor: isSelected
                        ? isPrivate
                          ? 'rgba(139,92,246,0.55)'
                          : `${eng.color}70`
                        : 'var(--kl-border)',
                      backgroundColor: isSelected
                        ? isPrivate
                          ? 'rgba(139,92,246,0.18)'
                          : `${eng.color}16`
                        : 'rgba(148,163,184,0.06)'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEngine(engineId)
                        onOpenChange(false)
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10"
                        style={{ backgroundColor: `${eng.color}20` }}
                      >
                        <EngineBrandGlyph engineId={engineId} className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold">{eng.name}</span>
                          <span className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65" style={{ backgroundColor: 'rgba(148,163,184,0.15)' }}>
                            {eng.bangs[0]}
                          </span>
                          {!isPrivate && isDefault && (
                            <span
                              className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide"
                              style={{ backgroundColor: 'rgba(59,130,246,0.2)', color: 'var(--kl-accent)' }}
                            >
                              Default
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] opacity-60">{eng.description}</p>
                      </div>
                    </button>

                    {!isPrivate && onPinDefaultEngine && !isDefault && (
                      <button
                        type="button"
                        onClick={() => {
                          onPinDefaultEngine(engineId)
                          onOpenChange(false)
                        }}
                        className="flex h-8 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-medium opacity-80 active:scale-95"
                        style={{ borderColor: 'var(--kl-border)' }}
                      >
                        <Pin className="h-3 w-3" />
                        Set
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export function QuickAnswerCard({
  answer,
  variant = 'default',
  accentColor = '#6366f1'
}: {
  answer: QuickAnswer
  variant?: 'default' | 'private'
  accentColor?: string
}) {
  const [copied, setCopied] = useState(false)
  const isPrivate = variant === 'private'

  const copyValue = () => {
    void navigator.clipboard?.writeText(answer.value).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  const Icon = answer.type === 'math' ? Calculator : answer.type === 'unit' ? Scale : Palette
  const label =
    answer.type === 'math'
      ? 'Instant Calculator'
      : answer.type === 'unit'
        ? 'Unit Conversion'
        : 'Color Inspector'

  return (
    <div
      onClick={copyValue}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') copyValue()
      }}
      className="flex items-center justify-between gap-3 rounded-2xl border p-3 transition active:scale-[0.99]"
      style={
        isPrivate
          ? {
              backgroundColor: 'rgba(255,255,255,0.06)',
              borderColor: 'rgba(139,92,246,0.35)'
            }
          : {
              backgroundColor: 'var(--kl-surface)',
              borderColor: `${accentColor}55`
            }
      }
    >
      <div className="flex min-w-0 items-center gap-3">
        {answer.type === 'color' && answer.colorHex ? (
          <span
            className="h-10 w-10 shrink-0 rounded-xl border border-white/20 shadow-inner"
            style={{ backgroundColor: answer.colorHex }}
          />
        ) : (
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10"
            style={{ backgroundColor: `${accentColor}24`, color: accentColor }}
          >
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider opacity-70">
            <Sparkles className="h-2.5 w-2.5" />
            {label}
          </div>
          <p className="truncate text-base font-bold tabular-nums">{answer.title}</p>
          <p className="truncate font-mono text-[11px] opacity-60">{answer.subtitle}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          copyValue()
        }}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition active:scale-95"
        style={
          copied
            ? {
                backgroundColor: 'rgba(16,185,129,0.18)',
                borderColor: 'rgba(16,185,129,0.45)',
                color: '#34d399'
              }
            : {
                backgroundColor: 'rgba(148,163,184,0.12)',
                borderColor: 'var(--kl-border)'
              }
        }
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}
