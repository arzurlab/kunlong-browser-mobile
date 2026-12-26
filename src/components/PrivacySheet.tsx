import { RotateCcw, Shield, ShieldAlert, ShieldCheck, ShieldOff, X } from 'lucide-react'
import { useMobileStore } from '../store/useMobileStore'

function extractOrigin(url?: string): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed.origin.toLowerCase()
  } catch {
    return null
  }
}

export function PrivacySheet() {
  const {
    privacy,
    tabs,
    activeTabId,
    updatePrivacyPrefs,
    togglePrivacyWhitelist,
    resetPrivacyStats,
    setActiveSheet
  } = useMobileStore()

  const activeTab = tabs.find((t) => t.id === activeTabId)
  const origin = extractOrigin(activeTab?.url)
  const prefs = privacy?.prefs
  const isWhitelisted = Boolean(
    origin && prefs?.whitelistedOrigins.some((o) => o.toLowerCase() === origin)
  )

  const StatusIcon =
    privacy?.masterStatus === 'ACTIVE'
      ? ShieldCheck
      : privacy?.masterStatus === 'OFF'
        ? ShieldOff
        : ShieldAlert

  const toggles: Array<{
    key: keyof NonNullable<typeof prefs>
    label: string
    desc: string
  }> = [
    { key: 'adBlockerEnabled', label: 'Ad Blocker', desc: 'Block known ad networks' },
    { key: 'trackerProtection', label: 'Tracker Protection', desc: 'Block analytics and beacons' },
    { key: 'stripTrackingParams', label: 'Clean Tracking URLs', desc: 'Strip utm_*, fbclid, gclid params' },
    { key: 'httpsOnlyMode', label: 'HTTPS-Only Mode', desc: 'Prefer encrypted connections' },
    { key: 'blockThirdPartyCookies', label: 'Block 3rd-Party Cookies', desc: 'Limit cross-site tracking' },
    { key: 'blockCookieBanners', label: 'Block Cookie Banners', desc: 'Reduce intrusive consent popups' },
    { key: 'globalPrivacyControl', label: 'Global Privacy Control', desc: 'Signal opt-out to websites' },
    { key: 'webrtcProtection', label: 'WebRTC Protection', desc: 'Prevent local IP leaks' }
  ]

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
          <Shield className="h-4 w-4 text-emerald-400" />
          <h2 className="text-base font-semibold">Privacy Shield</h2>
        </div>
        <button
          type="button"
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 opacity-70"
          aria-label="Close privacy shield"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div
          className="flex items-center justify-between rounded-2xl border p-4"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <div className="flex items-center gap-3">
            <StatusIcon
              className={`h-8 w-8 ${
                privacy?.masterStatus === 'ACTIVE'
                  ? 'text-emerald-400'
                  : privacy?.masterStatus === 'OFF'
                    ? 'text-rose-400'
                    : 'text-amber-400'
              }`}
            />
            <div>
              <p className="text-sm font-semibold">
                Shield {privacy?.masterStatus === 'ACTIVE' ? 'Active' : privacy?.masterStatus === 'OFF' ? 'Off' : 'Partially Active'}
              </p>
              <p className="text-xs opacity-60">
                {origin ?? 'Internal page'}
              </p>
            </div>
          </div>
          {origin && (
            <button
              type="button"
              onClick={() => void togglePrivacyWhitelist(origin)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                isWhitelisted
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {isWhitelisted ? 'Enable Shield' : 'Pause for Site'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <p className="text-lg font-bold">{privacy?.stats.adsBlockedTotal ?? 0}</p>
            <p className="text-[11px] opacity-60">Ads Blocked</p>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <p className="text-lg font-bold">{privacy?.stats.trackersBlockedTotal ?? 0}</p>
            <p className="text-[11px] opacity-60">Trackers Blocked</p>
          </div>
        </div>

        <div className="space-y-2">
          {prefs &&
            toggles.map((item) => {
              const enabled = Boolean(prefs[item.key])
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => void updatePrivacyPrefs({ [item.key]: !enabled })}
                  className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left"
                  style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                >
                  <div>
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-[11px] opacity-60">{item.desc}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      enabled ? 'bg-emerald-500/20 text-emerald-300' : 'opacity-50'
                    }`}
                  >
                    {enabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              )
            })}
        </div>

        <button
          type="button"
          onClick={() => void resetPrivacyStats()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium opacity-80"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Shield Counters
        </button>
      </div>
    </div>
  )
}
