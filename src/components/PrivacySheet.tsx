import { RotateCcw, Shield, ShieldAlert, ShieldCheck, ShieldOff, Trash2, X } from 'lucide-react'
import type { PrivacyShieldPrefs } from '../api/tauriBridge'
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

const STANDARD_PRESET: Partial<PrivacyShieldPrefs> = {
  adBlockerEnabled: true,
  trackerProtection: true,
  stripTrackingParams: true,
  httpsOnlyMode: true,
  dnsOverHttps: true,
  webrtcProtection: true,
  globalPrivacyControl: true,
  blockThirdPartyCookies: true,
  blockCookieBanners: true,
  fingerprintResistance: false,
  blockPings: true,
  strictReferrer: false,
  spoofLanguage: false
}

const STRICT_PRESET: Partial<PrivacyShieldPrefs> = {
  adBlockerEnabled: true,
  trackerProtection: true,
  stripTrackingParams: true,
  httpsOnlyMode: true,
  dnsOverHttps: true,
  webrtcProtection: true,
  globalPrivacyControl: true,
  blockThirdPartyCookies: true,
  blockCookieBanners: true,
  fingerprintResistance: true,
  blockPings: true,
  strictReferrer: true,
  spoofLanguage: true
}

export function PrivacySheet() {
  const {
    privacy,
    tabs,
    activeTabId,
    updatePrivacyPrefs,
    togglePrivacyWhitelist,
    resetPrivacyStats,
    showToast,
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
    {
      key: 'fingerprintResistance',
      label: 'Fingerprint Resistance',
      desc: 'Reduce browser fingerprinting signals'
    },
    {
      key: 'stripTrackingParams',
      label: 'Clean Tracking URLs',
      desc: 'Strip utm_*, fbclid, gclid params'
    },
    { key: 'httpsOnlyMode', label: 'HTTPS-Only Mode', desc: 'Prefer encrypted connections' },
    { key: 'dnsOverHttps', label: 'DNS over HTTPS', desc: 'Encrypt DNS lookups' },
    {
      key: 'blockThirdPartyCookies',
      label: 'Block 3rd-Party Cookies',
      desc: 'Limit cross-site tracking'
    },
    {
      key: 'blockCookieBanners',
      label: 'Block Cookie Banners',
      desc: 'Reduce intrusive consent popups'
    },
    {
      key: 'globalPrivacyControl',
      label: 'Global Privacy Control',
      desc: 'Signal opt-out to websites'
    },
    { key: 'webrtcProtection', label: 'WebRTC Protection', desc: 'Prevent local IP leaks' },
    { key: 'blockPings', label: 'Block Hyperlink Pings', desc: 'Stop link click tracking' },
    { key: 'strictReferrer', label: 'Strict Referrer', desc: 'Trim cross-origin referrers' },
    { key: 'spoofLanguage', label: 'Spoof Language', desc: 'Reduce locale uniqueness' },
    {
      key: 'clearCacheOnExit',
      label: 'Clear Cache on Exit',
      desc: 'Wipe cached data when closing'
    }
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
        {/* Status card */}
        <div
          className="flex items-center justify-between rounded-2xl border p-4"
          style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <StatusIcon
              className={`h-8 w-8 shrink-0 ${
                privacy?.masterStatus === 'ACTIVE'
                  ? 'text-emerald-400'
                  : privacy?.masterStatus === 'OFF'
                    ? 'text-rose-400'
                    : 'text-amber-400'
              }`}
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold">
                Shield{' '}
                {privacy?.masterStatus === 'ACTIVE'
                  ? 'Active'
                  : privacy?.masterStatus === 'OFF'
                    ? 'Off'
                    : 'Partially Active'}
              </p>
              <p className="truncate text-xs opacity-60">{origin ?? 'Internal page'}</p>
            </div>
          </div>
          {origin && (
            <button
              type="button"
              onClick={() => void togglePrivacyWhitelist(origin)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                isWhitelisted
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {isWhitelisted ? 'Enable Shield' : 'Pause for Site'}
            </button>
          )}
        </div>

        {/* All 4 stats counters */}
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
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <p className="text-lg font-bold">
              {privacy?.stats.fingerprintProbesBlockedTotal ?? 0}
            </p>
            <p className="text-[11px] opacity-60">Fingerprint Probes</p>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
          >
            <p className="text-lg font-bold">{privacy?.stats.httpsUpgradesTotal ?? 0}</p>
            <p className="text-[11px] opacity-60">HTTPS Upgrades</p>
          </div>
        </div>

        {/* Presets + DoH/Proxy status */}
        <div className="space-y-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                void updatePrivacyPrefs(STANDARD_PRESET)
                showToast('Applied Standard privacy preset')
              }}
              className="flex-1 rounded-xl border py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              Standard Preset
            </button>
            <button
              type="button"
              onClick={() => {
                void updatePrivacyPrefs(STRICT_PRESET)
                showToast('Applied Strict privacy preset')
              }}
              className="flex-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-300"
            >
              Strict Preset
            </button>
          </div>
          {prefs && (
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span
                className="rounded-full border px-2.5 py-1 opacity-80"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                DoH: {prefs.dnsOverHttps ? prefs.dohProvider || 'cloudflare' : 'off'}
              </span>
              <span
                className="rounded-full border px-2.5 py-1 opacity-80"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                Proxy: {prefs.proxyMode || 'off'}
              </span>
            </div>
          )}
        </div>

        {/* Whitelisted origins */}
        {prefs && prefs.whitelistedOrigins.length > 0 && (
          <div className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider opacity-50">
              Paused Sites ({prefs.whitelistedOrigins.length})
            </h3>
            {prefs.whitelistedOrigins.map((site) => (
              <div
                key={site}
                className="flex items-center justify-between rounded-xl border px-3 py-2"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <span className="truncate text-xs">{site}</span>
                <button
                  type="button"
                  onClick={() => void togglePrivacyWhitelist(site)}
                  className="rounded-lg p-1 text-rose-400 opacity-80"
                  aria-label={`Remove ${site} from whitelist`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Protection toggles */}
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
