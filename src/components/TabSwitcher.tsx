import { useState } from 'react'
import { Copy, EyeOff, Globe, Lock, Pin, Plus, Search, Trash2, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

const SPACE_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4']

export function TabSwitcher() {
  const {
    spaces,
    activeSpaceId,
    tabs,
    activeTabId,
    selectSpace,
    createSpace,
    removeSpace,
    selectTab,
    closeTab,
    closeOtherTabs,
    createTab,
    duplicateTab,
    togglePinTab,
    setActiveSheet
  } = useMobileStore()

  const [query, setQuery] = useState('')
  const [showNewSpace, setShowNewSpace] = useState(false)
  const [spaceName, setSpaceName] = useState('')
  const [spaceColor, setSpaceColor] = useState(SPACE_COLORS[0])
  const [spaceIsolated, setSpaceIsolated] = useState(false)

  const filteredTabs = tabs.filter((t) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q)
  })

  const sortedTabs = [...filteredTabs].sort((a, b) => Number(b.isPinned) - Number(a.isPinned))

  const handleCreateSpace = () => {
    const name = spaceName.trim()
    if (!name) return
    void createSpace({ name, color: spaceColor, icon: 'globe', isolated: spaceIsolated })
    setSpaceName('')
    setSpaceIsolated(false)
    setShowNewSpace(false)
  }

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col backdrop-blur-md"
      style={{ backgroundColor: 'var(--kl-bg)', color: 'var(--kl-fg)' }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
      >
        <h2 className="text-base font-semibold">Tabs ({tabs.length})</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void createTab(undefined, undefined, true)}
            className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-medium"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            title="New Private Tab"
          >
            <EyeOff className="h-3.5 w-3.5" />
            Private
          </button>
          <button
            type="button"
            onClick={() => void createTab()}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--kl-accent)' }}
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('none')}
            className="rounded-full p-2 opacity-70"
            aria-label="Close tab switcher"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Spaces strip */}
      <div className="space-y-2 border-b px-3 py-2.5" style={{ borderColor: 'var(--kl-border)' }}>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {spaces.map((space) => {
            const isActive = space.id === activeSpaceId
            return (
              <div key={space.id} className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => void selectSpace(space.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                  style={{
                    borderColor: isActive ? space.color || 'var(--kl-accent)' : 'var(--kl-border)',
                    backgroundColor: isActive ? `${space.color || '#3b82f6'}22` : 'var(--kl-surface)'
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: space.color || 'var(--kl-accent)' }}
                  />
                  {space.name}
                  {space.isolated && <Lock className="h-3 w-3 opacity-70" />}
                </button>
                {spaces.length > 1 && isActive && (
                  <button
                    type="button"
                    onClick={() => void removeSpace(space.id)}
                    className="ml-0.5 rounded-full p-1 text-rose-400 opacity-70"
                    aria-label="Delete space"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            )
          })}
          <button
            type="button"
            onClick={() => setShowNewSpace((v) => !v)}
            className="shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium opacity-80"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            + Space
          </button>
        </div>

        {showNewSpace && (
          <div
            className="space-y-2 rounded-xl border p-2.5"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <input
              type="text"
              value={spaceName}
              onChange={(e) => setSpaceName(e.target.value)}
              placeholder="Space name (e.g. Work, Personal)"
              className="w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-xs outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5">
                {SPACE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSpaceColor(c)}
                    className={`h-5 w-5 rounded-full ${spaceColor === c ? 'ring-2 ring-white' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] opacity-80">
                <input
                  type="checkbox"
                  checked={spaceIsolated}
                  onChange={(e) => setSpaceIsolated(e.target.checked)}
                />
                Separate profile
              </label>
            </div>
            <button
              type="button"
              onClick={handleCreateSpace}
              className="w-full rounded-lg py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--kl-accent)' }}
            >
              Create Space
            </button>
          </div>
        )}

        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-1.5"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <Search className="h-3.5 w-3.5 opacity-50" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tabs..."
            className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
          />
        </div>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-4 content-start">
        {sortedTabs.map((tab) => {
          const isActive = tab.id === activeTabId
          return (
            <div
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className="flex h-36 cursor-pointer flex-col justify-between rounded-2xl border p-3 transition"
              style={{
                borderColor: isActive ? 'var(--kl-accent)' : 'var(--kl-border)',
                backgroundColor: 'var(--kl-surface)'
              }}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  {tab.isPrivate ? (
                    <EyeOff className="h-3.5 w-3.5 shrink-0 text-purple-400" />
                  ) : (
                    <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--kl-accent)' }} />
                  )}
                  <span className="truncate text-xs font-semibold">{tab.title || 'New Tab'}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    void closeTab(tab.id)
                  }}
                  className="rounded-full p-0.5 opacity-60"
                  aria-label="Close tab"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="truncate text-[11px] opacity-60">{tab.url}</p>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    void togglePinTab(tab.id)
                  }}
                  className={`rounded-lg p-1 ${tab.isPinned ? 'text-amber-400' : 'opacity-50'}`}
                  aria-label={tab.isPinned ? 'Unpin tab' : 'Pin tab'}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    void duplicateTab(tab.id)
                  }}
                  className="rounded-lg p-1 opacity-50"
                  aria-label="Duplicate tab"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {activeTabId && tabs.length > 1 && (
        <div className="border-t p-3" style={{ borderColor: 'var(--kl-border)' }}>
          <button
            type="button"
            onClick={() => void closeOtherTabs(activeTabId)}
            className="w-full rounded-xl border py-2 text-xs font-medium opacity-80"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            Close other unpinned tabs
          </button>
        </div>
      )}
    </div>
  )
}
