import { Settings as SettingsIcon, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

const ENGINES = [
  { id: 'duckduckgo', label: 'DuckDuckGo' },
  { id: 'google', label: 'Google' },
  { id: 'bing', label: 'Bing' }
]

export function SettingsSheet() {
  const { settings, coreVersion, updateSearchEngine, setActiveSheet } = useMobileStore()
  const activeEngine = settings?.defaultSearchEngine ?? 'duckduckgo'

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

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 text-xs text-slate-400">
          <p className="font-medium text-slate-200">Kunlong Mobile</p>
          <p className="mt-1">Shared Rust core: kunlong-core v{coreVersion}</p>
        </section>
      </div>
    </div>
  )
}
