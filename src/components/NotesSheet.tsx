import { useEffect, useState } from 'react'
import { FileText, Save, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

export function NotesSheet() {
  const { spaces, activeSpaceId, notes, loadNotes, saveNotes, setActiveSheet, showToast } =
    useMobileStore()
  const activeSpace = spaces.find((s) => s.id === activeSpaceId)
  const [draft, setDraft] = useState(notes)

  useEffect(() => {
    void loadNotes()
  }, [activeSpaceId, loadNotes])

  useEffect(() => {
    setDraft(notes)
  }, [notes])

  const handleSave = async () => {
    await saveNotes(draft)
    showToast('Notes saved')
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
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
          <div>
            <h2 className="text-base font-semibold leading-tight">Space Notes</h2>
            {activeSpace && <p className="text-[11px] opacity-60">{activeSpace.name}</p>}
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

      <div className="flex-1 p-4">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => void saveNotes(draft)}
          placeholder="Write notes for this Space. Saved locally in SQLite..."
          className="h-full w-full resize-none rounded-2xl border p-4 text-sm leading-relaxed outline-none placeholder:opacity-50"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        />
      </div>
    </div>
  )
}
