//! Shared pure-Rust core for Kunlong Browser.
//!
//! This crate has NO Electron or Tauri dependencies so it can be embedded in:
//! - Desktop Electron via `kunlong-napi`
//! - Mobile (Android & iOS) via Tauri v2 in `apps/mobile/src-tauri`

pub mod adblock;
pub mod models;
pub mod storage;

pub use adblock::AdBlocker;
pub use models::*;
pub use storage::{CoreError, CoreResult, Database};

/// Version of the `kunlong-core` crate.
pub const CORE_VERSION: &str = env!("CARGO_PKG_VERSION");

/// Returns the version string of `kunlong-core`.
pub fn core_version() -> &'static str {
    CORE_VERSION
}
