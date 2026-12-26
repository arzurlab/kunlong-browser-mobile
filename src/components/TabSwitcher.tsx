import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  EyeOff,
  FolderPlus,
  Globe,
  Layers,
  Lock,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X
} from 'lucide-react'
import type { Tab, TabGroup } from '../api/tauriBridge'
import { GROUP_COLORS, groupById, resolveGroupColor } from '../lib/tabGroups'
import { useMobileStore } from '../store/useMobileStore'

const SPACE_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4']

export function TabSwitcher() {
  const {
    spaces,
    activeSpaceId,
    tabs,
    groups,
    activeTabId,
    selectSpace,
    createSpace,
    updateSpace,
    removeSpace,
    selectTab,
    closeTab,
    closeOtherTabs,
    tidyDuplicateTabs,
    createTab,
    duplicateTab,
    togglePinTab,
    createGroup,
    updateGroup,
    removeGroup,
    assignTabToGroup,
    setActiveSheet
  } = useMobileStore()

  const [query, setQuery] = useState('')
  const [showNewSpace, setShowNewSpace] = useState(false)
  const [spaceName, setSpaceName] = useState('')
  const [spaceColor, setSpaceColor] = useState(SPACE_COLORS[0])
  const [spaceIsolated, setSpaceIsolated] = useState(false)

  const [editingSpaceId, setEditingSpaceId] = useState<string | null>(null)
  const [editSpaceName, setEditSpaceName] = useState('')
  const [editSpaceColor, setEditSpaceColor] = useState(SPACE_COLORS[0])

  const [showNewGroup, setShowNewGroup] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [groupColor, setGroupColor] = useState(GROUP_COLORS[0])
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [editGroupName, setEditGroupName] = useState('')
  const [assigningTabId, setAssigningTabId] = useState<string | null>(null)

  const gById = useMemo(() => groupById(groups), [groups])

  const filteredTabs = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = !q
      ? tabs
      : tabs.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.url.toLowerCase().includes(q)
        )
    return [...list].sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
  }, [tabs, query])

  const ungroupedTabs = useMemo(
    () => filteredTabs.filter((t) => !t.groupId || !gById.has(t.groupId)),
    [filteredTabs, gById]
  )

  const tabsByGroup = useMemo(() => {
    const map = new Map<string, Tab[]>()
    for (const g of groups) map.set(g.id, [])
    for (const t of filteredTabs) {
      if (t.groupId && map.has(t.groupId)) {
        map.get(t.groupId)!.push(t)
      }
    }
    return map
  }, [groups, filteredTabs])

  const handleCreateSpace = () => {
    const name = spaceName.trim()
    if (!name) return
    void createSpace({ name, color: spaceColor, icon: 'globe', isolated: spaceIsolated })
    setSpaceName('')
    setSpaceIsolated(false)
    setShowNewSpace(false)
  }

  const startEditSpace = () => {
    const active = spaces.find((s) => s.id === activeSpaceId)
    if (!active) return
    setEditingSpaceId(active.id)
    setEditSpaceName(active.name)
    setEditSpaceColor(active.color || SPACE_COLORS[0])
    setShowNewSpace(false)
  }

  const handleSaveSpaceEdit = () => {
    if (!editingSpaceId || !editSpaceName.trim()) return
    void updateSpace(editingSpaceId, {
      name: editSpaceName.trim(),
      color: editSpaceColor
    })
    setEditingSpaceId(null)
  }

  const handleCreateGroup = () => {
    const name = groupName.trim()
    if (!name) return
    void createGroup({ name, color: groupColor })
    setGroupName('')
    setShowNewGroup(false)
  }

  const startEditGroup = (group: TabGroup) => {
    setEditingGroupId(group.id)
    setEditGroupName(group.name)
  }

  const handleSaveGroupEdit = (groupId: string) => {
    if (!editGroupName.trim()) {
      setEditingGroupId(null)
      return
    }
    void updateGroup(groupId, { name: editGroupName.trim() })
    setEditingGroupId(null)
  }

  const renderTabCard = (tab: Tab) => {
    const isActive = tab.id === activeTabId
    const tabGroup = tab.groupId ? gById.get(tab.groupId) : undefined
    const groupTint = tabGroup ? resolveGroupColor(tabGroup, gById) : undefined
    const isAssigning = assigningTabId === tab.id

    return (
      <div
        key={tab.id}
        onClick={() => selectTab(tab.id)}
        className="relative flex h-36 cursor-pointer flex-col justify-between rounded-2xl border p-3 transition"
        style={{
          borderColor: isActive
            ? tab.isPrivate
              ? '#a855f7'
              : 'var(--kl-accent)'
            : groupTint
              ? `${groupTint}66`
              : 'var(--kl-border)',
          backgroundColor: 'var(--kl-surface)'
        }}
      >
        <div className="flex items-start justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            {tab.isPrivate ? (
              <EyeOff className="h-3.5 w-3.5 shrink-0 text-purple-400" />
            ) : (
              <Globe
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: groupTint || 'var(--kl-accent)' }}
              />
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
          <div className="flex items-center gap-0.5">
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
            {groups.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setAssigningTabId(isAssigning ? null : tab.id)
                }}
                className={`rounded-lg p-1 ${tabGroup ? 'opacity-90' : 'opacity-50'}`}
                style={tabGroup ? { color: groupTint } : undefined}
                aria-label="Assign to group"
                title="Assign to group"
              >
                <Layers className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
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

        {isAssigning && (
          <div
            className="absolute inset-x-1 bottom-9 z-20 max-h-32 overflow-y-auto rounded-xl border p-1 shadow-xl"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                void assignTabToGroup(tab.id, null)
                setAssigningTabId(null)
              }}
              className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-left text-[11px] opacity-80"
            >
              <span className="h-2 w-2 rounded-full border border-current opacity-40" />
              No group
            </button>
            {groups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  void assignTabToGroup(tab.id, g.id)
                  setAssigningTabId(null)
                }}
                className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-left text-[11px]"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: resolveGroupColor(g, gById) }}
                />
                <span className="truncate">{g.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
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
            <EyeOff className="h-3.5 w-3.5 text-purple-400" />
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

      {/* Spaces strip + search + group/tidy actions */}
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
                    backgroundColor: isActive
                      ? `${space.color || '#3b82f6'}22`
                      : 'var(--kl-surface)'
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: space.color || 'var(--kl-accent)' }}
                  />
                  {space.name}
                  {space.isolated && <Lock className="h-3 w-3 opacity-70" />}
                </button>
                {isActive && (
                  <button
                    type="button"
                    onClick={startEditSpace}
                    className="ml-0.5 rounded-full p-1 opacity-60"
                    aria-label="Edit space"
                  >
                    <Edit3 className="h-3 w-3" />
                  </button>
                )}
                {spaces.length > 1 && isActive && (
                  <button
                    type="button"
                    onClick={() => void removeSpace(space.id)}
                    className="rounded-full p-1 text-rose-400 opacity-70"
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
            onClick={() => {
              setEditingSpaceId(null)
              setShowNewSpace((v) => !v)
            }}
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

        {editingSpaceId && (
          <div
            className="space-y-2 rounded-xl border p-2.5"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <input
              type="text"
              value={editSpaceName}
              onChange={(e) => setEditSpaceName(e.target.value)}
              placeholder="Rename space..."
              className="w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-xs outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5">
                {SPACE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setEditSpaceColor(c)}
                    className={`h-5 w-5 rounded-full ${editSpaceColor === c ? 'ring-2 ring-white' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingSpaceId(null)}
                  className="rounded-lg border px-2.5 py-1 text-[11px] opacity-75"
                  style={{ borderColor: 'var(--kl-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSpaceEdit}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: 'var(--kl-accent)' }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <div
            className="flex flex-1 items-center gap-2 rounded-xl border px-3 py-1.5"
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
          <button
            type="button"
            onClick={() => setShowNewGroup((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            title="New Tab Group"
          >
            <FolderPlus className="h-3.5 w-3.5" style={{ color: 'var(--kl-accent)' }} />
            Group
          </button>
          <button
            type="button"
            onClick={() => void tidyDuplicateTabs()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            title="Close duplicate tabs"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Tidy
          </button>
        </div>

        {showNewGroup && (
          <div
            className="space-y-2 rounded-xl border p-2.5"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (e.g. Research, Docs)"
              className="w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-xs outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {GROUP_COLORS.slice(0, 8).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGroupColor(c)}
                    className={`h-4.5 w-4.5 rounded-full ${groupColor === c ? 'ring-2 ring-white' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleCreateGroup}
                className="shrink-0 rounded-lg px-3 py-1 text-[11px] font-semibold text-white"
                style={{ backgroundColor: 'var(--kl-accent)' }}
              >
                Add
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Grouped tabs */}
        {groups.map((group) => {
          const groupTabs = tabsByGroup.get(group.id) ?? []
          if (query.trim() && groupTabs.length === 0) return null
          const color = resolveGroupColor(group, gById)
          const isEditing = editingGroupId === group.id

          return (
            <section key={group.id} className="space-y-2">
              <div
                className="flex items-center justify-between rounded-xl border px-3 py-2"
                style={{
                  borderColor: `${color}55`,
                  backgroundColor: `${color}15`
                }}
              >
                <button
                  type="button"
                  onClick={() => void updateGroup(group.id, { collapsed: !group.collapsed })}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  {group.collapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  )}
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {isEditing ? (
                    <input
                      type="text"
                      value={editGroupName}
                      onChange={(e) => setEditGroupName(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={() => handleSaveGroupEdit(group.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveGroupEdit(group.id)
                      }}
                      autoFocus
                      className="min-w-0 flex-1 rounded border bg-transparent px-1.5 py-0.5 text-xs outline-none"
                      style={{ borderColor: 'var(--kl-border)' }}
                    />
                  ) : (
                    <span className="truncate text-xs font-semibold">{group.name}</span>
                  )}
                  <span className="text-[11px] opacity-60">({groupTabs.length})</span>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEditGroup(group)}
                    className="rounded-lg p-1 opacity-60"
                    aria-label="Rename group"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeGroup(group.id)}
                    className="rounded-lg p-1 text-rose-400 opacity-70"
                    aria-label="Delete group"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {!group.collapsed && groupTabs.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {groupTabs.map(renderTabCard)}
                </div>
              )}
              {!group.collapsed && groupTabs.length === 0 && (
                <p className="px-2 text-[11px] opacity-50">
                  No tabs in this group yet. Tap the layers icon on a tab to assign it.
                </p>
              )}
            </section>
          )
        })}

        {/* Ungrouped tabs */}
        {ungroupedTabs.length > 0 && (
          <section className="space-y-2">
            {groups.length > 0 && (
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider opacity-50">
                Other Tabs ({ungroupedTabs.length})
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              {ungroupedTabs.map(renderTabCard)}
            </div>
          </section>
        )}

        {filteredTabs.length === 0 && (
          <div className="flex h-36 items-center justify-center text-xs opacity-60">
            No tabs match "{query}"
          </div>
        )}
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
