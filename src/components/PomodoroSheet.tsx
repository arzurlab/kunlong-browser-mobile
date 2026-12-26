import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

type Mode = 'focus' | 'short' | 'long'

const MODE_CONFIG: Record<Mode, { label: string; seconds: number }> = {
  focus: { label: 'Focus', seconds: 25 * 60 },
  short: { label: 'Short Break', seconds: 5 * 60 },
  long: { label: 'Long Break', seconds: 15 * 60 }
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function PomodoroSheet() {
  const { setActiveSheet, showToast } = useMobileStore()
  const [mode, setMode] = useState<Mode>('focus')
  const [remaining, setRemaining] = useState(MODE_CONFIG.focus.seconds)
  const [running, setRunning] = useState(false)
  const [sessions, setSessions] = useState(0)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false)
          if (mode === 'focus') {
            setSessions((c) => c + 1)
            showToast('Focus session complete!')
          } else {
            showToast('Break complete!')
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, mode, showToast])

  const switchMode = (next: Mode) => {
    setRunning(false)
    setMode(next)
    setRemaining(MODE_CONFIG[next].seconds)
  }

  const total = MODE_CONFIG[mode].seconds
  const progress = total > 0 ? ((total - remaining) / total) * 100 : 0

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
          <Timer className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
          <h2 className="text-base font-semibold">Focus Timer</h2>
        </div>
        <button
          type="button"
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 opacity-70"
          aria-label="Close focus timer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
        <div className="flex w-full max-w-xs gap-2">
          {(Object.keys(MODE_CONFIG) as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className="flex-1 rounded-xl py-2 text-xs font-semibold"
              style={{
                backgroundColor: mode === m ? 'var(--kl-accent)' : 'var(--kl-surface)',
                color: mode === m ? '#ffffff' : 'var(--kl-fg)'
              }}
            >
              {MODE_CONFIG[m].label}
            </button>
          ))}
        </div>

        <div
          className="relative flex h-56 w-56 flex-col items-center justify-center rounded-full border-4"
          style={{
            borderColor: 'var(--kl-border)',
            backgroundColor: 'var(--kl-surface)'
          }}
        >
          <span className="font-mono text-5xl font-bold tracking-tight">
            {formatClock(remaining)}
          </span>
          <span className="mt-2 text-xs uppercase tracking-widest opacity-60">
            {MODE_CONFIG[mode].label}
          </span>
          <div className="mt-3 h-1 w-28 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full transition-all"
              style={{ width: `${progress}%`, backgroundColor: 'var(--kl-accent)' }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (remaining === 0) setRemaining(MODE_CONFIG[mode].seconds)
              setRunning((v) => !v)
            }}
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--kl-accent)' }}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false)
              setRemaining(MODE_CONFIG[mode].seconds)
            }}
            className="rounded-full border p-3 opacity-80"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            aria-label="Reset timer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs opacity-60">
          Completed focus sessions: <strong className="opacity-100">{sessions}</strong>
        </p>
      </div>
    </div>
  )
}
