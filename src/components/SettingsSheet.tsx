import { useState } from 'react'
import {
  Check,
  Database,
  Home,
  Info,
  Languages,
  Layers,
  Palette,
  RotateCcw,
  Search,
  Settings as SettingsIcon,
  Shield,
  X,
  Zap
} from 'lucide-react'
import { APP_ICONS, DEFAULT_APP_ICON, isAppIconId } from '../constants/appIcons'
import { ACCENT_PRESETS, BROWSER_THEMES } from '../lib/browserThemes'
import { BROWSER_FONTS, browserFonts, resolveBrowserFont } from '../lib/browserFonts'
import { LANGUAGES } from '../lib/i18n'
import { SEARCH_ENGINE_LIST } from '../lib/searchEngines'
import { useMobileStore } from '../store/useMobileStore'

type SettingsSection =
  | 'appearance'
  | 'languages'
  | 'startup'
  | 'search'
  | 'tabs'
  | 'privacy'
  | 'performance'
  | 'backup'
  | 'about'

const SECTIONS: Array<{ id: SettingsSection; label: string; icon: typeof Palette }> = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'languages', label: 'Languages', icon: Languages },
  { id: 'startup', label: 'Start', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'tabs', label: 'Tabs', icon: Layers },
  { id: 'privacy', label: 'Privacy', icon: Shield },
  { id: 'performance', label: 'Perf', icon: Zap },
  { id: 'backup', label: 'Backup', icon: Database },
  { id: 'about', label: 'About', icon: Info }
]

const WEB_COLOR_SCHEMES = [
  { id: 'match-browser', label: 'Match Browser Theme' },
  { id: 'dark', label: 'Always Dark' },
  { id: 'light', label: 'Always Light' },
  { id: 'system', label: 'Follow OS Setting' }
]

const DOH_PROVIDERS = [
  { id: 'cloudflare', label: 'Cloudflare' },
  { id: 'quad9', label: 'Quad9' },
  { id: 'mullvad', label: 'Mullvad' },
  { id: 'adguard', label: 'AdGuard' }
]

const PROXY_MODES = [
  { id: 'off', label: 'Off' },
  { id: 'system', label: 'System' },
  { id: 'tor', label: 'Tor' },
  { id: 'custom', label: 'Custom' }
]

const BACKUP_CATEGORIES = [
  'settings',
  'privacy',
  'spaces',
  'tabs',
  'bookmarks',
  'history',
  'notes'
]

function ToggleRow({
  label,
  desc,
  value,
  onToggle
}: {
  label: string
  desc?: string
  value: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left"
      style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {desc && <p className="text-[11px] opacity-60">{desc}</p>}
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
          value ? 'bg-emerald-500/20 text-emerald-300' : 'opacity-50'
        }`}
      >
        {value ? 'ON' : 'OFF'}
      </span>
    </button>
  )
}

export function SettingsSheet() {
  const {
    settings,
    privacy,
    coreVersion,
    updateSettings,
    resetSettings,
    updatePrivacyPrefs,
    exportBackup,
    importBackup,
    clearHistory,
    setActiveSheet,
    showToast
  } = useMobileStore()

  const [section, setSection] = useState<SettingsSection>('appearance')
  const [backupJson, setBackupJson] = useState('')
  const [backupCats, setBackupCats] = useState<string[]>(BACKUP_CATEGORIES)
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge')
  const [customUrlInput, setCustomUrlInput] = useState('')

  const activeEngine = settings?.defaultSearchEngine ?? 'duckduckgo'
  const activeIcon = isAppIconId(settings?.appIcon) ? settings.appIcon : DEFAULT_APP_ICON
  const activeFont = resolveBrowserFont(settings?.browserFont)
  const customUrls = settings?.startupCustomUrls ?? []
  const p = privacy?.prefs

  const handleExport = async () => {
    const res = await exportBackup(backupCats)
    if (!res) {
      showToast('Backup export requires desktop/mobile app runtime')
      return
    }
    setBackupJson(res.json)
    await navigator.clipboard?.writeText(res.json).catch(() => {})
    showToast(`Exported (${res.counts.spaces} spaces, ${res.counts.bookmarks} bookmarks)`)
  }

  const handleImport = async () => {
    if (!backupJson.trim()) {
      showToast('Paste backup JSON first')
      return
    }
    try {
      const res = await importBackup(backupJson, importMode)
      if (res) {
        showToast(`Imported (${res.mode})`)
      }
    } catch {
      showToast('Invalid backup JSON')
    }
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
          <SettingsIcon className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
          <h2 className="text-base font-semibold">Settings</h2>
        </div>
        <button
          type="button"
          onClick={() => setActiveSheet('none')}
          className="rounded-full p-2 opacity-70"
          aria-label="Close settings"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Horizontal section tabs */}
      <div
        className="flex gap-1.5 overflow-x-auto border-b px-3 py-2"
        style={{ borderColor: 'var(--kl-border)' }}
      >
        {SECTIONS.map((s) => {
          const Icon = s.icon
          const active = section === s.id
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{
                borderColor: active ? 'var(--kl-accent)' : 'var(--kl-border)',
                backgroundColor: active ? 'var(--kl-accent)' : 'var(--kl-surface)',
                color: active ? '#ffffff' : 'var(--kl-fg)'
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {s.label}
            </button>
          )
        })}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {section === 'appearance' && (
          <>
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Theme Mode
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(['light', 'dark', 'system'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => void updateSettings({ theme: mode })}
                    className="rounded-xl border py-2 text-xs font-semibold capitalize"
                    style={{
                      borderColor: settings?.theme === mode ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Accent Color Presets
              </h3>
              <div className="flex flex-wrap gap-2">
                {ACCENT_PRESETS.map((preset) => {
                  const selected = settings?.accentPreset === preset.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => void updateSettings({ accentPreset: preset.id })}
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs"
                      style={{
                        borderColor: selected ? preset.hex : 'var(--kl-border)',
                        backgroundColor: 'var(--kl-surface)'
                      }}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: preset.hex }}
                      />
                      {preset.name}
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Desktop Browser Themes ({BROWSER_THEMES.length})
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {BROWSER_THEMES.map((theme) => {
                  const selected = settings?.accentPreset === theme.id
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => void updateSettings({ accentPreset: theme.id })}
                      className="flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium"
                      style={{
                        borderColor: selected ? theme.darkPrimary : 'var(--kl-border)',
                        backgroundColor: theme.dark.background,
                        color: theme.dark.foreground
                      }}
                    >
                      <span className="truncate">{theme.name}</span>
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                        style={{ backgroundColor: theme.darkPrimary }}
                      />
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Website Color Scheme
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {WEB_COLOR_SCHEMES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void updateSettings({ webColorScheme: opt.id })}
                    className="rounded-xl border px-3 py-2 text-left text-xs font-medium"
                    style={{
                      borderColor:
                        settings?.webColorScheme === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Browser Font
              </h3>
              <select
                value={activeFont}
                onChange={(e) => void updateSettings({ browserFont: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                {BROWSER_FONTS.map((fontId) => (
                  <option key={fontId} value={fontId} className="bg-slate-900 text-slate-100">
                    {browserFonts[fontId].label}
                  </option>
                ))}
              </select>
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                  Default Page Zoom
                </h3>
                <span className="text-xs font-semibold">{settings?.defaultZoom ?? 100}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={200}
                step={5}
                value={settings?.defaultZoom ?? 100}
                onChange={(e) => void updateSettings({ defaultZoom: Number(e.target.value) })}
                className="w-full"
              />
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                App Icon
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {APP_ICONS.map((icon) => {
                  const selected = activeIcon === icon.id
                  return (
                    <button
                      key={icon.id}
                      type="button"
                      onClick={() => void updateSettings({ appIcon: icon.id })}
                      className="relative flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-center"
                      style={{
                        borderColor: selected ? 'var(--kl-accent)' : 'var(--kl-border)',
                        backgroundColor: 'var(--kl-surface)'
                      }}
                      aria-pressed={selected}
                    >
                      {selected && (
                        <span
                          className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: 'var(--kl-accent)' }}
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      )}
                      <img
                        src={icon.src}
                        alt={icon.label}
                        className="h-14 w-14 rounded-2xl object-cover shadow-md"
                      />
                      <span className="text-[11px] font-medium leading-tight">{icon.label}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="space-y-2">
              <ToggleRow
                label="Blur Links"
                desc="Blur URLs and links when idle"
                value={Boolean(settings?.blurLinks)}
                onToggle={() => void updateSettings({ blurLinks: !settings?.blurLinks })}
              />
              <ToggleRow
                label="Smooth Scrolling"
                desc="Use smooth animations while scrolling"
                value={settings?.smoothScrolling !== false}
                onToggle={() =>
                  void updateSettings({ smoothScrolling: !(settings?.smoothScrolling !== false) })
                }
              />
              <ToggleRow
                label="Theme Animations"
                desc="Enable subtle theme visual effects"
                value={settings?.themeAnimations !== false}
                onToggle={() =>
                  void updateSettings({ themeAnimations: !(settings?.themeAnimations !== false) })
                }
              />
              <ToggleRow
                label="Start Page Animations"
                desc="Animate start page elements"
                value={settings?.startPageSceneAnimations !== false}
                onToggle={() =>
                  void updateSettings({
                    startPageSceneAnimations: !(settings?.startPageSceneAnimations !== false)
                  })
                }
              />
            </section>
          </>
        )}

        {section === 'languages' && (
          <section className="space-y-3">
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Interface Language
              </h3>
              <select
                value={settings?.language ?? 'system'}
                onChange={(e) => void updateSettings({ language: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900 text-slate-100">
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Translate Pages To
              </h3>
              <select
                value={settings?.translateTo ?? ''}
                onChange={(e) => void updateSettings({ translateTo: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <option value="" className="bg-slate-900 text-slate-100">
                  Same as interface
                </option>
                {LANGUAGES.filter((l) => l.id !== 'system').map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900 text-slate-100">
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <ToggleRow
              label="Spellcheck"
              desc="Check spelling while typing"
              value={settings?.spellcheck !== false}
              onToggle={() =>
                void updateSettings({ spellcheck: !(settings?.spellcheck !== false) })
              }
            />
          </section>
        )}

        {section === 'startup' && (
          <section className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                On Startup
              </h3>
              {[
                { id: 'previous-session', label: 'Restore previous session' },
                { id: 'new-tab', label: 'Open New Tab page' },
                { id: 'custom-urls', label: 'Open specific pages' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void updateSettings({ startupBehavior: opt.id })}
                  className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    borderColor:
                      settings?.startupBehavior === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                    backgroundColor: 'var(--kl-surface)'
                  }}
                >
                  <span>{opt.label}</span>
                  {settings?.startupBehavior === opt.id && (
                    <Check className="h-4 w-4" style={{ color: 'var(--kl-accent)' }} />
                  )}
                </button>
              ))}
            </div>

            {settings?.startupBehavior === 'custom-urls' && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="https://example.com"
                    className="flex-1 rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                    style={{ borderColor: 'var(--kl-border)' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customUrlInput.trim()) return
                      void updateSettings({
                        startupCustomUrls: [...customUrls, customUrlInput.trim()]
                      })
                      setCustomUrlInput('')
                    }}
                    className="rounded-xl px-3 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--kl-accent)' }}
                  >
                    Add
                  </button>
                </div>
                {customUrls.map((u, idx) => (
                  <div
                    key={`${u}-${idx}`}
                    className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                    style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
                  >
                    <span className="truncate">{u}</span>
                    <button
                      type="button"
                      onClick={() =>
                        void updateSettings({
                          startupCustomUrls: customUrls.filter((_, i) => i !== idx)
                        })
                      }
                      className="text-rose-400"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                New Tab Page
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'start-page', label: 'Kunlong Start Page' },
                  { id: 'command-bar', label: 'Search Home' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void updateSettings({ newTabPage: opt.id })}
                    className="rounded-xl border px-3 py-2.5 text-xs font-medium"
                    style={{
                      borderColor:
                        settings?.newTabPage === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Favorites Bar
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'always', label: 'Always' },
                  { id: 'new-tab', label: 'New Tab' },
                  { id: 'never', label: 'Never' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void updateSettings({ favoritesBar: opt.id })}
                    className="rounded-xl border py-2 text-xs font-medium"
                    style={{
                      borderColor:
                        settings?.favoritesBar === opt.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {section === 'search' && (
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
              Search Engine (with !bangs)
            </h3>
            <div className="space-y-1.5">
              {SEARCH_ENGINE_LIST.map((engine) => (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => void updateSettings({ defaultSearchEngine: engine.id })}
                  className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left"
                  style={{
                    borderColor:
                      activeEngine === engine.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                    backgroundColor: 'var(--kl-surface)'
                  }}
                >
                  <div>
                    <p className="text-sm font-medium">{engine.name}</p>
                    <p className="text-[11px] opacity-60">
                      {engine.description} · {engine.bangs.join(', ')}
                    </p>
                  </div>
                  {activeEngine === engine.id && (
                    <span className="text-xs font-semibold" style={{ color: 'var(--kl-accent)' }}>
                      Active
                    </span>
                  )}
                </button>
              ))}
            </div>
            <ToggleRow
              label="Search Suggestions"
              desc="Show live suggestions while typing"
              value={settings?.searchSuggestions !== false}
              onToggle={() =>
                void updateSettings({ searchSuggestions: !(settings?.searchSuggestions !== false) })
              }
            />
          </section>
        )}

        {section === 'tabs' && (
          <section className="space-y-3">
            <ToggleRow
              label="Add New Tabs on Top"
              desc="Place new tabs at the start of the list"
              value={Boolean(settings?.newTabsOnTop)}
              onToggle={() => void updateSettings({ newTabsOnTop: !settings?.newTabsOnTop })}
            />
            <ToggleRow
              label="Auto Floating Mini-Player"
              desc="Keep playing videos visible when switching tabs"
              value={Boolean(settings?.autoMiniPlayer)}
              onToggle={() => void updateSettings({ autoMiniPlayer: !settings?.autoMiniPlayer })}
            />
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Auto-Archive Inactive Tabs
              </h3>
              <select
                value={settings?.autoArchiveDuration ?? 'off'}
                onChange={(e) => void updateSettings({ autoArchiveDuration: e.target.value })}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <option value="off" className="bg-slate-900">Off</option>
                <option value="12h" className="bg-slate-900">After 12 hours</option>
                <option value="24h" className="bg-slate-900">After 24 hours</option>
                <option value="3d" className="bg-slate-900">After 3 days</option>
                <option value="7d" className="bg-slate-900">After 7 days</option>
              </select>
            </div>
          </section>
        )}

        {section === 'privacy' && p && (
          <section className="space-y-2.5">
            <ToggleRow
              label="Ad Blocker"
              value={p.adBlockerEnabled}
              onToggle={() => void updatePrivacyPrefs({ adBlockerEnabled: !p.adBlockerEnabled })}
            />
            <ToggleRow
              label="Tracker Protection"
              value={p.trackerProtection}
              onToggle={() => void updatePrivacyPrefs({ trackerProtection: !p.trackerProtection })}
            />
            <ToggleRow
              label="Fingerprint Resistance"
              value={p.fingerprintResistance}
              onToggle={() =>
                void updatePrivacyPrefs({ fingerprintResistance: !p.fingerprintResistance })
              }
            />
            <ToggleRow
              label="HTTPS-Only Mode"
              value={p.httpsOnlyMode}
              onToggle={() => void updatePrivacyPrefs({ httpsOnlyMode: !p.httpsOnlyMode })}
            />
            <ToggleRow
              label="Strip Tracking Parameters"
              desc="Clean utm_*, fbclid, gclid from URLs"
              value={p.stripTrackingParams}
              onToggle={() =>
                void updatePrivacyPrefs({ stripTrackingParams: !p.stripTrackingParams })
              }
            />
            <ToggleRow
              label="Block 3rd-Party Cookies"
              value={p.blockThirdPartyCookies}
              onToggle={() =>
                void updatePrivacyPrefs({ blockThirdPartyCookies: !p.blockThirdPartyCookies })
              }
            />
            <ToggleRow
              label="Block Pings / Beacons"
              value={p.blockPings}
              onToggle={() => void updatePrivacyPrefs({ blockPings: !p.blockPings })}
            />
            <ToggleRow
              label="Strict Referrer"
              value={p.strictReferrer}
              onToggle={() => void updatePrivacyPrefs({ strictReferrer: !p.strictReferrer })}
            />
            <ToggleRow
              label="Global Privacy Control"
              value={p.globalPrivacyControl}
              onToggle={() =>
                void updatePrivacyPrefs({ globalPrivacyControl: !p.globalPrivacyControl })
              }
            />
            <ToggleRow
              label="WebRTC Protection"
              value={p.webrtcProtection}
              onToggle={() => void updatePrivacyPrefs({ webrtcProtection: !p.webrtcProtection })}
            />
            <ToggleRow
              label="Spoof Language"
              value={p.spoofLanguage}
              onToggle={() => void updatePrivacyPrefs({ spoofLanguage: !p.spoofLanguage })}
            />
            <ToggleRow
              label="Block Cookie Banners"
              value={p.blockCookieBanners}
              onToggle={() =>
                void updatePrivacyPrefs({ blockCookieBanners: !p.blockCookieBanners })
              }
            />
            <ToggleRow
              label="Clear Cache on Exit"
              value={p.clearCacheOnExit}
              onToggle={() => void updatePrivacyPrefs({ clearCacheOnExit: !p.clearCacheOnExit })}
            />
            <ToggleRow
              label="Safe Browsing"
              desc="Warn about phishing and malware sites"
              value={settings?.safeBrowsing !== false}
              onToggle={() =>
                void updateSettings({ safeBrowsing: !(settings?.safeBrowsing !== false) })
              }
            />
            <ToggleRow
              label="DNS-over-HTTPS"
              value={p.dnsOverHttps}
              onToggle={() => void updatePrivacyPrefs({ dnsOverHttps: !p.dnsOverHttps })}
            />
            {p.dnsOverHttps && (
              <select
                value={p.dohProvider}
                onChange={(e) => void updatePrivacyPrefs({ dohProvider: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                {DOH_PROVIDERS.map((d) => (
                  <option key={d.id} value={d.id} className="bg-slate-900">
                    DoH Provider: {d.label}
                  </option>
                ))}
              </select>
            )}
            <div className="space-y-1.5 pt-1">
              <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">
                Proxy Mode
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {PROXY_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void updatePrivacyPrefs({ proxyMode: m.id })}
                    className="rounded-lg border py-1.5 text-xs font-medium"
                    style={{
                      borderColor: p.proxyMode === m.id ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {p.proxyMode === 'custom' && (
                <input
                  type="text"
                  value={p.proxyUrl}
                  onChange={(e) => void updatePrivacyPrefs({ proxyUrl: e.target.value })}
                  placeholder="socks5://127.0.0.1:9050"
                  className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                  style={{ borderColor: 'var(--kl-border)' }}
                />
              )}
            </div>
          </section>
        )}

        {section === 'performance' && (
          <section className="space-y-3">
            <ToggleRow
              label="Memory Saver"
              desc="Sleep inactive tabs to reduce RAM usage"
              value={settings?.memorySaverEnabled !== false}
              onToggle={() =>
                void updateSettings({
                  memorySaverEnabled: !(settings?.memorySaverEnabled !== false)
                })
              }
            />
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="opacity-60">Sleep Timeout</span>
                <span className="font-semibold">{settings?.sleepTimeoutMinutes ?? 30} min</span>
              </div>
              <input
                type="range"
                min={5}
                max={240}
                step={5}
                value={settings?.sleepTimeoutMinutes ?? 30}
                onChange={(e) =>
                  void updateSettings({ sleepTimeoutMinutes: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>
            <button
              type="button"
              onClick={() => void clearHistory('all')}
              className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300"
            >
              Clear All Browsing History
            </button>
          </section>
        )}

        {section === 'backup' && (
          <section className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {BACKUP_CATEGORIES.map((cat) => {
                const selected = backupCats.includes(cat)
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setBackupCats((prev) =>
                        prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                      )
                    }
                    className="rounded-full border px-2.5 py-1 text-xs capitalize"
                    style={{
                      borderColor: selected ? 'var(--kl-accent)' : 'var(--kl-border)',
                      backgroundColor: 'var(--kl-surface)'
                    }}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="w-full rounded-xl py-2.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--kl-accent)' }}
            >
              Export Backup JSON
            </button>
            <textarea
              value={backupJson}
              onChange={(e) => setBackupJson(e.target.value)}
              placeholder="Exported JSON appears here, or paste a Kunlong backup JSON to import..."
              className="h-36 w-full rounded-xl border bg-transparent p-3 font-mono text-[11px] outline-none"
              style={{ borderColor: 'var(--kl-border)' }}
            />
            <div className="flex gap-2">
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                <option value="merge" className="bg-slate-900">Merge</option>
                <option value="replace" className="bg-slate-900">Replace</option>
              </select>
              <button
                type="button"
                onClick={() => void handleImport()}
                className="flex-1 rounded-xl border py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
              >
                Import Backup
              </button>
            </div>
          </section>
        )}

        {section === 'about' && (
          <section className="space-y-3">
            <div
              className="rounded-xl border p-4 text-xs"
              style={{ borderColor: 'var(--kl-border)', backgroundColor: 'var(--kl-surface)' }}
            >
              <p className="text-sm font-semibold">Kunlong Browser Mobile</p>
              <p className="mt-1 opacity-70">Shared Rust core: kunlong-core v{coreVersion}</p>
              <p className="mt-0.5 opacity-70">Desktop feature parity baseline: v0.1.27 (b45a892)</p>
            </div>
            <ToggleRow
              label="Auto-Update"
              desc="Check for updates automatically"
              value={settings?.autoUpdate !== false}
              onToggle={() =>
                void updateSettings({ autoUpdate: !(settings?.autoUpdate !== false) })
              }
            />
            <button
              type="button"
              onClick={() => void resetSettings()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset All Settings to Defaults
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
