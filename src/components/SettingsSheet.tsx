import { Check, Settings as SettingsIcon, X } from 'lucide-react'
import { APP_ICONS, DEFAULT_APP_ICON, isAppIconId } from '../constants/appIcons'
import { useMobileStore } from '../store/useMobileStore'

const ENGINES = [
  { id: 'duckduckgo', label: 'DuckDuckGo' },
  { id: 'google', label: 'Google' },
  { id: 'bing', label: 'Bing' }
]

export function SettingsSheet() {
  const { settings, coreVersion, updateSearchEngine, updateAppIcon, setActiveSheet } =
    useMobileStore()
  const activeEngine = settings?.defaultSearchEngine ?? 'duckduckgo'
  const activeIcon = isAppIconId(settings?.appIcon) ? settings.appIcon : DEFAULT_APP_ICON

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold text-slate-100">Settings</h2>
        </div>
        <button
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 text-slate-400 active:bg-slate-800"
          aria-label="Close settings"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Search Engine
          </h3>
          <div className="space-y-1.5">
            {ENGINES.map((engine) => (
              <button
                key={engine.id}
                onClick={() => void updateSearchEngine(engine.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                  activeEngine === engine.id
                    ? 'border-blue-500 bg-blue-500/10 text-blue-300'
                    : 'border-slate-800 bg-slate-900 text-slate-200'
                }`}
              >
                <span>{engine.label}</span>
                {activeEngine === engine.id && <span className="text-xs">Active</span>}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            App Icon
          </h3>
          <div className="grid grid-cols-3 gap-2.5">
            {APP_ICONS.map((icon) => {
              const selected = activeIcon === icon.id
              return (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => void updateAppIcon(icon.id)}
                  className={`relative flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-center transition-colors ${
                    selected
                      ? 'border-blue-500 bg-blue-500/10 text-blue-200'
                      : 'border-slate-800 bg-slate-900 text-slate-300 active:bg-slate-800'
                  }`}
                  aria-pressed={selected}
                >
                  {selected && (
                    <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  )}
                  <img
                    src={icon.src}
                    alt={icon.label}
                    className="h-14 w-14 rounded-2xl object-cover shadow-md"
                  />
                  <span className="text-[11px] font-medium leading-tight">{icon.label}</span>
                </button>
              )
            })}
          </div>
          <p className="text-[11px] text-slate-500">
            Saved in app preferences. Updating the OS home-screen launcher icon on Android/iOS
            requires native alternate-icon configuration.
          </p>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 text-xs text-slate-400">
          <p className="font-medium text-slate-200">Kunlong Mobile</p>
          <p className="mt-1">Shared Rust core: kunlong-core v{coreVersion}</p>
        </section>
      </div>
    </div>
  )
}
