import { Plus, X, Globe } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

export function TabSwitcher() {
  const { tabs, activeTabId, selectTab, closeTab, createTab, setActiveSheet } = useMobileStore()

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h2 className="text-base font-semibold text-slate-100">Tabs ({tabs.length})</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void createTab()}
            className="flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1.5 text-sm font-medium text-white active:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New
          </button>
          <button
            onClick={() => setActiveSheet('none')}
            className="rounded-full p-2 text-slate-400 active:bg-slate-800"
            aria-label="Close tab switcher"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-4">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId
          return (
            <div
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className={`flex h-36 cursor-pointer flex-col justify-between rounded-2xl border p-3 transition ${
                isActive
                  ? 'border-blue-500 bg-slate-900 ring-1 ring-blue-500/40'
                  : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Globe className="h-4 w-4 shrink-0 text-blue-400" />
                  <span className="truncate text-sm font-medium text-slate-100">
                    {tab.title || 'New Tab'}
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    void closeTab(tab.id)
                  }}
                  className="rounded-full p-1 text-slate-400 active:bg-slate-800"
                  aria-label="Close tab"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="truncate text-xs text-slate-400">{tab.url}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
