import type { Tab, TabGroup } from '../api/tauriBridge'

export const MAX_GROUP_DEPTH = 8

export const GROUP_COLORS = [
  '#6366f1', // Indigo
  '#3b82f6', // Blue
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#f97316', // Orange
  '#ef4444', // Red
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#64748b'  // Slate
]

export function groupById(groups: TabGroup[]): Map<string, TabGroup> {
  return new Map(groups.map((g) => [g.id, g]))
}

export function resolveGroupColor(
  group: TabGroup,
  byId: Map<string, TabGroup>,
  fallback = '#6366f1'
): string {
  let cur: TabGroup | undefined = group
  const seen = new Set<string>()
  while (cur && !seen.has(cur.id)) {
    if (cur.color) return cur.color
    seen.add(cur.id)
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  }
  return fallback
}

export function groupDepth(
  groupId: string | null | undefined,
  byId: Map<string, TabGroup>
): number {
  let depth = 0
  let cur = groupId ? byId.get(groupId) : undefined
  const seen = new Set<string>()
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    depth++
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  }
  return depth
}

export function tabsInGroupTree(groupId: string, groups: TabGroup[], tabs: Tab[]): Tab[] {
  const ids = new Set<string>([groupId])
  let grew = true
  while (grew) {
    grew = false
    for (const g of groups) {
      if (g.parentId && ids.has(g.parentId) && !ids.has(g.id)) {
        ids.add(g.id)
        grew = true
      }
    }
  }
  return tabs.filter((t) => t.groupId && ids.has(t.groupId))
}
