import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckSquare, Clock, Copy, FileText, Heading2, Save, Trash2, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

export function NotesSheet() {
  const { spaces, activeSpaceId, notes, loadNotes, saveNotes, setActiveSheet, showToast } =
    useMobileStore()
  const activeSpace = spaces.find((s) => s.id === activeSpaceId)
  const [draft, setDraft] = useState(notes)
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty'>('saved')
  const [confirmClear, setConfirmClear] = useState(false)
  const timerRef = useRef<number | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    void loadNotes()
  }, [activeSpaceId, loadNotes])

  useEffect(() => {
    setDraft(notes)
    setSaveState('saved')
  }, [notes])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const scheduleAutosave = (value: string) => {
    setSaveState('dirty')
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(async () => {
      setSaveState('saving')
      await saveNotes(value)
      setSaveState('saved')
    }, 600)
  }

  const handleChange = (next: string) => {
    setDraft(next)
    scheduleAutosave(next)
  }

  const handleSave = async () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    setSaveState('saving')
    await saveNotes(draft)
    setSaveState('saved')
    showToast('Notes saved')
  }

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current
    if (!el) {
      handleChange(draft ? `${draft}\n${snippet}` : snippet)
      return
    }
    const start = el.selectionStart ?? draft.length
    const end = el.selectionEnd ?? draft.length
    const next = draft.slice(0, start) + snippet + draft.slice(end)
    handleChange(next)
    window.requestAnimationFrame(() => {
      el.focus()
      el.selectionStart = el.selectionEnd = start + snippet.length
    })
  }

  const handleClear = async () => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    if (timerRef.current) window.clearTimeout(timerRef.current)
    setDraft('')
    setConfirmClear(false)
    setSaveState('saving')
    await saveNotes('')
    setSaveState('saved')
    showToast('Notes cleared')
  }

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(draft).catch(() => {})
    showToast('Notes copied')
  }

  const stats = useMemo(() => {
    const trimmed = draft.trim()
    const words = trimmed ? trimmed.split(/\s+/).length : 0
    return { words, chars: draft.length }
  }, [draft])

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
          <FileText className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
          <div>
            <h2 className="text-base font-semibold leading-tight">Space Notes</h2>
            <p className="text-[11px] opacity-60">
              {activeSpace ? `${activeSpace.name} · ` : ''}
              {saveState === 'saving'
                ? 'Saving…'
                : saveState === 'dirty'
                  ? 'Unsaved changes'
                  : 'Saved'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--kl-accent)' }}
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('none')}
            className="rounded-full p-2 opacity-70 active:opacity-100"
            aria-label="Close notes"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Quick insert toolbar */}
      <div
        className="flex items-center justify-between border-b px-3 py-2"
        style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => insertSnippet('## ')}
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <Heading2 className="h-3.5 w-3.5" /> Heading
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('- [ ] ')}
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <CheckSquare className="h-3.5 w-3.5" /> Task
          </button>
          <button
            type="button"
            onClick={() =>
              insertSnippet(`[${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}] `)
            }
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <Clock className="h-3.5 w-3.5" /> Time
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="rounded-lg p-1.5 opacity-70"
            aria-label="Copy notes"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleClear()}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
              confirmClear ? 'bg-rose-500/20 text-rose-300' : 'text-rose-400 opacity-80'
            }`}
            aria-label="Clear notes"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {confirmClear ? 'Confirm?' : ''}
          </button>
        </div>
      </div>

      <div className="flex-1 p-4">
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => {
            setConfirmClear(false)
            handleChange(e.target.value)
          }}
          onBlur={() => void saveNotes(draft)}
          placeholder="Write notes for this Space. Auto-saved locally in SQLite..."
          className="h-full w-full resize-none rounded-2xl border p-4 text-sm leading-relaxed outline-none placeholder:opacity-50"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        />
      </div>

      <div
        className="flex items-center justify-between border-t px-4 py-2 text-[11px] opacity-60"
        style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-chrome)' }}
      >
        <span>
          {stats.words} word{stats.words === 1 ? '' : 's'} · {stats.chars} chars
        </span>
        <span>Local SQLite storage</span>
      </div>
    </div>
  )
}
