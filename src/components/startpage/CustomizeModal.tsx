import { RotateCcw, X } from 'lucide-react'
import {
  DEFAULT_PREFS,
  LAYOUT_OPTIONS,
  WALLPAPER_OPTIONS,
  type StartPageLayout,
  type StartPagePrefs
} from './types'

function LayoutThumb({
  layout,
  active,
  accent
}: {
  layout: StartPageLayout
  active: boolean
  accent: string
}) {
  const fill = active ? accent : 'currentColor'
  const op = active ? 0.9 : 0.45
  const soft = active ? 0.3 : 0.18
  switch (layout) {
    case 'lumora':
      return (
        <svg viewBox="0 0 64 40" className="h-8 w-full rounded bg-black/20 p-1" aria-hidden>
          <rect x="2" y="2" width="60" height="4" rx="2" fill={fill} opacity={soft} />
          <rect x="2" y="9" width="26" height="6" rx="2" fill={fill} opacity={op} />
          <rect x="2" y="18" width="18" height="3" rx="1.5" fill={fill} opacity={soft} />
          <rect x="32" y="9" width="30" height="14" rx="3" fill={fill} opacity={0.6} />
          <rect x="2" y="26" width="18" height="11" rx="2" fill={fill} opacity={soft} />
          <rect x="23" y="26" width="18" height="11" rx="2" fill={fill} opacity={soft} />
          <rect x="44" y="26" width="18" height="11" rx="2" fill={fill} opacity={soft} />
        </svg>
      )
    case 'zen':
      return (
        <svg viewBox="0 0 64 40" className="h-8 w-full rounded bg-black/20 p-1" aria-hidden>
          <rect x="14" y="6" width="36" height="8" rx="3" fill={fill} opacity={op} />
          <rect x="8" y="18" width="48" height="7" rx="3.5" fill={fill} opacity={0.65} />
          <rect x="16" y="29" width="32" height="5" rx="2.5" fill={fill} opacity={soft} />
        </svg>
      )
    case 'cutout':
      return (
        <svg viewBox="0 0 64 40" className="h-8 w-full rounded bg-black/20 p-1" aria-hidden>
          <rect x="2" y="2" width="34" height="12" rx="3" fill={fill} opacity={soft} />
          <rect x="39" y="2" width="11" height="12" rx="3" fill={fill} opacity={op} />
          <rect x="52" y="2" width="10" height="12" rx="3" fill={fill} opacity={op} />
          <rect x="2" y="17" width="60" height="8" rx="3" fill={fill} opacity={0.65} />
          <rect x="2" y="28" width="60" height="10" rx="3" fill={fill} opacity={soft} />
        </svg>
      )
    case 'classic':
    default:
      return (
        <svg viewBox="0 0 64 40" className="h-8 w-full rounded bg-black/20 p-1" aria-hidden>
          <rect x="2" y="2" width="60" height="11" rx="3" fill={fill} opacity={op} />
          <rect x="2" y="16" width="13" height="7" rx="2" fill={fill} opacity={soft} />
          <rect x="17" y="16" width="14" height="7" rx="2" fill={fill} opacity={soft} />
          <rect x="33" y="16" width="14" height="7" rx="2" fill={fill} opacity={soft} />
          <rect x="49" y="16" width="13" height="7" rx="2" fill={fill} opacity={soft} />
          <rect x="2" y="26" width="34" height="11" rx="2" fill={fill} opacity={soft} />
          <rect x="39" y="26" width="23" height="11" rx="2" fill={fill} opacity={soft} />
        </svg>
      )
  }
}

export function CustomizeModal({
  open,
  onClose,
  prefs,
  accent,
  onUpdate,
  onReset
}: {
  open: boolean
  onClose: () => void
  prefs: StartPagePrefs
  accent: string
  onUpdate: <K extends keyof StartPagePrefs>(key: K, value: StartPagePrefs[K]) => void
  onReset: () => void
}) {
  if (!open) return null

  const toggles: { key: keyof StartPagePrefs; label: string }[] = [
    { key: 'showClockGreeting', label: 'Clock & greeting' },
    { key: 'clock24h', label: '24-hour clock' },
    { key: 'showSeconds', label: 'Show seconds' },
    { key: 'showQuickEngines', label: 'Quick search engine pills' },
    { key: 'showShortcuts', label: 'Shortcuts grid' },
    { key: 'showBento', label: 'Bento widgets (Activity, Notes, Timer)' },
    { key: 'compactMode', label: 'Compact spacing' }
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[82vh] w-full max-w-md overflow-y-auto rounded-t-3xl border p-4 pb-8 shadow-2xl"
        style={{
          backgroundColor: 'var(--kl-chrome)',
          borderColor: 'var(--kl-border)',
          color: 'var(--kl-fg)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold">Customize Start Page</h2>
            <p className="text-[11px] opacity-60">Layout, wallpaper, clock & widgets</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onReset}
              className="flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium opacity-75"
              style={{ borderColor: 'var(--kl-border)' }}
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{ backgroundColor: 'rgba(148,163,184,0.16)' }}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Layouts */}
        <div className="mb-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider opacity-60">Layout</p>
          <div className="grid grid-cols-2 gap-2">
            {LAYOUT_OPTIONS.map((opt) => {
              const active = prefs.layout === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate('layout', opt.id)}
                  className="rounded-2xl border p-2 text-left transition active:scale-[0.98]"
                  style={{
                    borderColor: active ? accent : 'var(--kl-border)',
                    backgroundColor: active ? `${accent}18` : 'rgba(148,163,184,0.06)'
                  }}
                >
                  <LayoutThumb layout={opt.id} active={active} accent={accent} />
                  <p className="mt-1.5 text-xs font-semibold">{opt.name}</p>
                  <p className="text-[10px] opacity-60">{opt.subtitle}</p>
                </button>
              )
            })}
          </div>
        </div>

        {/* Wallpapers */}
        <div className="mb-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider opacity-60">
            Wallpaper Preset
          </p>
          <div className="grid grid-cols-3 gap-2">
            {WALLPAPER_OPTIONS.map((wp) => {
              const active = prefs.wallpaper === wp.id
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onUpdate('wallpaper', wp.id)}
                  className="flex flex-col items-center gap-1 rounded-2xl border p-1.5 transition active:scale-95"
                  style={{
                    borderColor: active ? accent : 'var(--kl-border)',
                    backgroundColor: active ? `${accent}18` : 'transparent'
                  }}
                >
                  <span
                    className="h-7 w-full rounded-xl border border-white/15"
                    style={{ background: wp.swatch }}
                  />
                  <span className="text-[10px] font-medium">{wp.name}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Custom Background URL + Dim */}
        <div className="mb-4 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">
            Custom Background Image URL
          </p>
          <div className="flex items-center gap-1.5">
            <input
              type="url"
              value={prefs.customBgUrl}
              onChange={(e) => onUpdate('customBgUrl', e.target.value)}
              placeholder="https://example.com/wallpaper.jpg"
              className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs outline-none placeholder:opacity-45"
              style={{
                backgroundColor: 'rgba(148,163,184,0.08)',
                borderColor: 'var(--kl-border)'
              }}
            />
            {prefs.customBgUrl && (
              <button
                type="button"
                onClick={() => onUpdate('customBgUrl', '')}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border opacity-70"
                style={{ borderColor: 'var(--kl-border)' }}
                aria-label="Clear background"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {prefs.customBgUrl && (
            <label className="flex items-center justify-between gap-3 text-[11px] opacity-80">
              <span>Overlay dim ({prefs.bgDim}%)</span>
              <input
                type="range"
                min={15}
                max={90}
                value={prefs.bgDim}
                onChange={(e) => onUpdate('bgDim', Number(e.target.value))}
                className="w-36 accent-blue-500"
              />
            </label>
          )}
        </div>

        {/* Greeting Name */}
        <div className="mb-4 space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Greeting Name</p>
          <input
            type="text"
            value={prefs.greetingName}
            onChange={(e) => onUpdate('greetingName', e.target.value)}
            placeholder={DEFAULT_PREFS.greetingName || 'Your name (optional)'}
            className="w-full rounded-xl border px-3 py-2 text-xs outline-none placeholder:opacity-45"
            style={{
              backgroundColor: 'rgba(148,163,184,0.08)',
              borderColor: 'var(--kl-border)'
            }}
          />
        </div>

        {/* Toggles */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Display</p>
          {toggles.map(({ key, label }) => {
            const checked = Boolean(prefs[key])
            return (
              <button
                key={key}
                type="button"
                onClick={() => onUpdate(key, !checked as StartPagePrefs[typeof key])}
                className="flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 text-xs transition"
                style={{
                  borderColor: 'var(--kl-border)',
                  backgroundColor: 'rgba(148,163,184,0.06)'
                }}
              >
                <span className="font-medium">{label}</span>
                <span
                  className="relative h-5 w-9 rounded-full transition-colors"
                  style={{ backgroundColor: checked ? accent : 'rgba(148,163,184,0.3)' }}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      checked ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
