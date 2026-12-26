# Kunlong Browser Mobile

Standalone **Tauri v2 + Rust + React 18** mobile browser for Android and iOS, separated from the Electron desktop repository.

## Project Structure

```text
kunlong-browser-mobile/
├── Cargo.toml                  # Rust workspace root (crates/kunlong-core + src-tauri)
├── crates/
│   └── kunlong-core/           # Pure Rust core: SQLite storage, models, adblock seam
├── src/                        # Mobile-first React 18 + Tailwind + Zustand UI
│   ├── api/tauriBridge.ts      # Tauri invoke bridge matching desktop window.api patterns
│   ├── components/             # Tab switcher, Bookmarks, History, Settings sheets
│   └── store/useMobileStore.ts # Mobile browser state store
├── src-tauri/                  # Tauri v2 host & #[tauri::command] handlers
│   ├── capabilities/default.json
│   ├── src/lib.rs
│   └── tauri.conf.json         # identifier: org.krongdevs.kunlong
└── .github/
    ├── desktop-upstream.json          # Tracks latest reviewed desktop release
    └── workflows/
        ├── release.yml                # Android APK + iOS build & GitHub Release on v* tags
        └── upstream-desktop-check.yml # Daily watcher for new arzurlab/kunlong-browser releases
```

## Development

### Prerequisites
- Node.js >= 20
- Rust toolchain (stable)
- For Android: Android Studio with SDK/NDK (`ANDROID_HOME`, `NDK_HOME`) and Rust targets:
  ```bash
  rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android i686-linux-android
  ```

### Install & Build Web UI
```bash
npm install
npm run build
```

### Rust Core Tests & Workspace Check
```bash
cargo test -p kunlong-core
cargo check --workspace
```

### Android (Windows / macOS / Linux)
```bash
npx tauri android init
npx tauri android dev
```

### iOS & Releases (GitHub Actions)
Trigger **Mobile Release (Android + iOS)** manually from the Actions tab, or push a version tag to automatically build and publish a GitHub Release:
```bash
git tag v0.1.0
git push origin v0.1.0
```

### Tracking Upstream Desktop Features
Desktop development lives in [arzurlab/kunlong-browser](https://github.com/arzurlab/kunlong-browser.git).
- [.github/desktop-upstream.json](.github/desktop-upstream.json) records the last reviewed desktop release (`v0.1.27`).
- **Check Upstream Desktop Releases** runs daily (and via `workflow_dispatch`) and opens a GitHub Issue whenever the desktop repo publishes a newer release, listing commits to review for mobile parity.

## License

GPL-3.0-only — see [LICENSE](LICENSE).
