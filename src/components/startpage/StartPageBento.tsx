import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  CheckSquare,
  FileText,
  History,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  X
} from 'lucide-react'
import type { BookmarkItem, HistoryEntry, Tab } from '../../api/tauriBridge'
import {
  formatRelativeTime,
  hostOf,
  loadTasks,
  saveTasks,
  type StartPageTask
} from './types'

const FOCUS_PRESETS = [
  { label: '25m', seconds: 25 * 60 },
  { label: '15m', seconds: 15 * 60 },
  { label: '5m', seconds: 5 * 60 }
]

function formatTimer(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60)
  const s = Math.max(0, seconds) % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function StartPageBento({
  spaceId,
  accent,
  history,
  tabs,
  bookmarks,
  notes,
  onNavigate,
  onSelectTab,
  onToggleBookmarkRead,
  onSaveNotes,
  onOpenSheet
}: {
  spaceId: string
  accent: string
  history: HistoryEntry[]
  tabs: Tab[]
  bookmarks: BookmarkItem[]
  notes: string
  onNavigate: (url: string) => void
  onSelectTab: (id: string) => void
  onToggleBookmarkRead: (id: string) => void
  onSaveNotes: (content: string) => void
  onOpenSheet: (sheet: 'history' | 'bookmarks' | 'notes' | 'tabs') => void
}) {
  const [activityTab, setActivityTab] = useState<'recent' | 'tabs' | 'reading'>('recent')
  const [notesMode, setNotesMode] = useState<'notes' | 'tasks'>('notes')
  const [draftNote, setDraftNote] = useState(notes)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const spaceIdRef = useRef(spaceId)
  const [tasks, setTasks] = useState<StartPageTask[]>(() => loadTasks(spaceId))
  const [newTaskText, setNewTaskText] = useState('')

  // Quick Focus / Pomodoro timer
  const [focusDuration, setFocusDuration] = useState(25 * 60)
  const [timeLeft, setTimeLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    spaceIdRef.current = spaceId
    setDraftNote(notes)
    setSaveState('idle')
  }, [notes, spaceId])

  useEffect(() => {
    setTasks(loadTasks(spaceId))
  }, [spaceId])

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  const handleNoteChange = (val: string) => {
    setDraftNote(val)
    setSaveState('saving')
  }

  useEffect(() => {
    if (saveState !== 'saving') return
    const originSpaceId = spaceId
    const t = window.setTimeout(() => {
      if (spaceIdRef.current !== originSpaceId) return
      onSaveNotes(draftNote)
      setSaveState('saved')
    }, 650)
    return () => window.clearTimeout(t)
  }, [draftNote, saveState, onSaveNotes, spaceId])

  const addTask = () => {
    const text = newTaskText.trim()
    if (!text) return
    const next: StartPageTask[] = [
      ...tasks,
      { id: `task-${Date.now()}`, text, done: false }
    ]
    setTasks(next)
    saveTasks(spaceId, next)
    setNewTaskText('')
  }

  const toggleTask = (id: string) => {
    const next = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    setTasks(next)
    saveTasks(spaceId, next)
  }

  const removeTask = (id: string) => {
    const next = tasks.filter((t) => t.id !== id)
    setTasks(next)
    saveTasks(spaceId, next)
  }

  const nowMs = Date.now()
  const recentItems = history
    .filter((h) => /^https?:\/\//i.test(h.url))
    .slice(0, 5)
  const webTabs = tabs.filter((t) => /^https?:\/\//i.test(t.url)).slice(0, 5)
  const readingList = bookmarks.filter((b) => b.isReadingList).slice(0, 5)
  const doneCount = tasks.filter((t) => t.done).length

  return (
    <div className="w-full space-y-3">
      {/* Activity Card: Recent / Open Tabs / Reading List */}
      <section
        className="rounded-3xl border p-3.5"
        style={{ backgroundColor: 'var(--kl-surface)', borderColor: 'var(--kl-border)' }}
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-full p-0.5" style={{ backgroundColor: 'rgba(148,163,184,0.12)' }}>
            {(
              [
                { id: 'recent', label: 'Recent', icon: History },
                { id: 'tabs', label: 'Tabs', icon: Layers },
                { id: 'reading', label: 'Reading', icon: BookOpen }
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = activityTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActivityTab(id)}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition"
                  style={
                    active
                      ? { backgroundColor: accent, color: '#fff' }
                      : { opacity: 0.7 }
                  }
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenSheet(
                activityTab === 'tabs'
                  ? 'tabs'
                  : activityTab === 'reading'
                    ? 'bookmarks'
                    : 'history'
              )
            }
            className="text-[11px] font-medium opacity-70 hover:opacity-100"
            style={{ color: accent }}
          >
            All
          </button>
        </div>

        <div className="space-y-1.5">
          {activityTab === 'recent' &&
            (recentItems.length > 0 ? (
              recentItems.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onNavigate(entry.url)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition active:scale-[0.99]"
                  style={{ backgroundColor: 'rgba(148,163,184,0.08)' }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{entry.title || hostOf(entry.url)}</p>
                    <p className="truncate text-[10px] opacity-55">{hostOf(entry.url)}</p>
                  </div>
                  <span className="shrink-0 text-[10px] opacity-50">
                    {formatRelativeTime(entry.visitedAt, nowMs)}
                  </span>
                </button>
              ))
            ) : (
              <p className="py-3 text-center text-xs opacity-50">No recent browsing yet.</p>
            ))}

          {activityTab === 'tabs' &&
            (webTabs.length > 0 ? (
              webTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition active:scale-[0.99]"
                  style={{ backgroundColor: 'rgba(148,163,184,0.08)' }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{tab.title || hostOf(tab.url)}</p>
                    <p className="truncate text-[10px] opacity-55">{hostOf(tab.url)}</p>
                  </div>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium opacity-70" style={{ backgroundColor: 'rgba(148,163,184,0.14)' }}>
                    Switch
                  </span>
                </button>
              ))
            ) : (
              <p className="py-3 text-center text-xs opacity-50">No web tabs open yet.</p>
            ))}

          {activityTab === 'reading' &&
            (readingList.length > 0 ? (
              readingList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs"
                  style={{ backgroundColor: 'rgba(148,163,184,0.08)' }}
                >
                  <button
                    type="button"
                    onClick={() => onToggleBookmarkRead(item.id)}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
                    style={{
                      borderColor: item.isRead ? '#10b981' : 'var(--kl-border)',
                      backgroundColor: item.isRead ? 'rgba(16,185,129,0.2)' : 'transparent',
                      color: '#34d399'
                    }}
                    aria-label={item.isRead ? 'Mark unread' : 'Mark read'}
                  >
                    {item.isRead && <Check className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.url)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className={`truncate font-medium ${item.isRead ? 'line-through opacity-50' : ''}`}>
                      {item.title}
                    </p>
                    <p className="truncate text-[10px] opacity-55">{hostOf(item.url)}</p>
                  </button>
                </div>
              ))
            ) : (
              <p className="py-3 text-center text-xs opacity-50">Your reading list is empty.</p>
            ))}
        </div>
      </section>

      {/* Space Notes & Tasks Checklist */}
      <section
        className="rounded-3xl border p-3.5"
        style={{ backgroundColor: 'var(--kl-surface)', borderColor: 'var(--kl-border)' }}
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-full p-0.5" style={{ backgroundColor: 'rgba(148,163,184,0.12)' }}>
            <button
              type="button"
              onClick={() => setNotesMode('notes')}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition"
              style={notesMode === 'notes' ? { backgroundColor: accent, color: '#fff' } : { opacity: 0.7 }}
            >
              <FileText className="h-3 w-3" />
              Notes
            </button>
            <button
              type="button"
              onClick={() => setNotesMode('tasks')}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition"
              style={notesMode === 'tasks' ? { backgroundColor: accent, color: '#fff' } : { opacity: 0.7 }}
            >
              <CheckSquare className="h-3 w-3" />
              Tasks{tasks.length > 0 ? ` (${doneCount}/${tasks.length})` : ''}
            </button>
          </div>
          <div className="flex items-center gap-2">
            {notesMode === 'notes' && saveState !== 'idle' && (
              <span className="text-[10px] opacity-55">
                {saveState === 'saving' ? 'Saving…' : 'Saved'}
              </span>
            )}
            <button
              type="button"
              onClick={() => onOpenSheet('notes')}
              className="text-[11px] font-medium"
              style={{ color: accent }}
            >
              Expand
            </button>
          </div>
        </div>

        {notesMode === 'notes' ? (
          <textarea
            value={draftNote}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder="Quick scratchpad for this space…"
            rows={3}
            className="w-full resize-none rounded-2xl border p-2.5 text-xs leading-relaxed outline-none placeholder:opacity-45"
            style={{
              backgroundColor: 'rgba(148,163,184,0.08)',
              borderColor: 'var(--kl-border)'
            }}
          />
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addTask()
                  }
                }}
                placeholder="Add a quick task…"
                className="min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none placeholder:opacity-50"
                style={{
                  backgroundColor: 'rgba(148,163,184,0.08)',
                  borderColor: 'var(--kl-border)'
                }}
              />
              <button
                type="button"
                onClick={addTask}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white active:scale-95"
                style={{ backgroundColor: accent }}
                aria-label="Add task"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-36 space-y-1 overflow-y-auto">
              {tasks.length === 0 ? (
                <p className="py-2 text-center text-[11px] opacity-50">No tasks in this space.</p>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs"
                    style={{ backgroundColor: 'rgba(148,163,184,0.08)' }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="shrink-0 opacity-85"
                      aria-label={task.done ? 'Uncheck task' : 'Complete task'}
                    >
                      {task.done ? (
                        <CheckSquare className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Square className="h-4 w-4 opacity-60" />
                      )}
                    </button>
                    <span className={`min-w-0 flex-1 truncate ${task.done ? 'line-through opacity-50' : ''}`}>
                      {task.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeTask(task.id)}
                      className="shrink-0 opacity-45 hover:opacity-100"
                      aria-label="Delete task"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
              {doneCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = tasks.filter((t) => !t.done)
                    setTasks(next)
                    saveTasks(spaceId, next)
                  }}
                  className="mt-1 inline-flex items-center gap-1 text-[10px] opacity-60 hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" /> Clear completed ({doneCount})
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Quick Focus / Pomodoro Widget */}
      <section
        className="flex items-center justify-between gap-3 rounded-3xl border px-3.5 py-3"
        style={{ backgroundColor: 'var(--kl-surface)', borderColor: 'var(--kl-border)' }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${accent}20`, color: accent }}
          >
            <Timer className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Focus Timer</p>
            <p className="font-mono text-base font-bold tabular-nums leading-tight">
              {formatTimer(timeLeft)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1">
            {FOCUS_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setRunning(false)
                  setFocusDuration(preset.seconds)
                  setTimeLeft(preset.seconds)
                }}
                className="rounded-lg px-2 py-1 text-[10px] font-semibold transition"
                style={{
                  backgroundColor:
                    focusDuration === preset.seconds
                      ? `${accent}25`
                      : 'rgba(148,163,184,0.12)',
                  color: focusDuration === preset.seconds ? accent : undefined
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white active:scale-95"
            style={{ backgroundColor: accent }}
            aria-label={running ? 'Pause timer' : 'Start timer'}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false)
              setTimeLeft(focusDuration)
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl border opacity-75 active:scale-95"
            style={{ borderColor: 'var(--kl-border)' }}
            aria-label="Reset timer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  )
}
