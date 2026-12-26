import { useMemo, useState } from 'react'
import { Keyboard, Search, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

interface ShortcutGroup {
  title: string
  items: Array<{ description: string; keys: string[] }>
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    items: [
      { description: 'Focus address bar', keys: ['Ctrl', 'L'] },
      { description: 'Reload page', keys: ['Ctrl', 'R'] },
      { description: 'Reload page (alt)', keys: ['F5'] },
      { description: 'Go back', keys: ['Alt', '←'] },
      { description: 'Go forward', keys: ['Alt', '→'] }
    ]
  },
  {
    title: 'Tabs & Sheets',
    items: [
      { description: 'New tab', keys: ['Ctrl', 'T'] },
      { description: 'Open settings', keys: ['Ctrl', ','] },
      { description: 'Keyboard shortcuts', keys: ['Ctrl', '/'] },
      { description: 'Close active sheet', keys: ['Esc'] }
    ]
  },
  {
    title: 'Search Bangs',
    items: [
      { description: 'DuckDuckGo search', keys: ['!ddg', 'query'] },
      { description: 'Google search', keys: ['!g', 'query'] },
      { description: 'Bing search', keys: ['!b', 'query'] },
      { description: 'Brave search', keys: ['!br', 'query'] },
      { description: 'Ecosia search', keys: ['!e', 'query'] },
      { description: 'Startpage search', keys: ['!sp', 'query'] }
    ]
  }
]

export function ShortcutsSheet() {
  const { setActiveSheet } = useMobileStore()
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SHORTCUT_GROUPS
    return SHORTCUT_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          i.description.toLowerCase().includes(q) ||
          i.keys.join(' ').toLowerCase().includes(q)
      )
    })).filter((g) => g.items.length > 0)
  }, [query])

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col backdrop-blur-md"
      style={{ backgroundColor: 'var(--kl-bg)', color: 'var(--kl-fg)' }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
      >
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
          <h2 className="text-base font-semibold">Keyboard Shortcuts & Bangs</h2>
        </div>
        <button
          type="button"
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 opacity-70"
          aria-label="Close shortcuts"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b p-3" style={{ borderColor: 'var(--kl-border)' }}>
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-2"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <Search className="h-4 w-4 opacity-50" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter shortcuts or bangs..."
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-50"
          />
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {groups.length === 0 ? (
          <p className="text-center text-xs opacity-60">No shortcut matches "{query}".</p>
        ) : (
          groups.map((group) => (
            <section key={group.title} className="space-y-2">
              <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider opacity-50">
                {group.title}
              </h3>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li
                    key={item.description}
                    className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{
                      borderColor: 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    <span>{item.description}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k, i) => (
                        <kbd
                          key={i}
                          className="min-w-[24px] rounded-md border px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold"
                          style={{
                            borderColor: 'var(--kl-border)',
                            backgroundColor: 'var(--kl-chrome)'
                          }}
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  )
}
