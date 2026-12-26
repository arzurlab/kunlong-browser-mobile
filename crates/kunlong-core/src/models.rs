use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// ---------------------------------------------------------------------------
// Spaces
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Space {
    pub id: String,
    pub user_id: String,
    pub name: String,
    pub color: String,
    pub icon: String,
    pub order: i64,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub isolated: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CreateSpaceData {
    pub name: String,
    pub color: Option<String>,
    pub icon: Option<String>,
    pub order: Option<i64>,
    pub initial_url: Option<String>,
    pub initial_title: Option<String>,
    pub isolated: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateSpaceData {
    pub name: Option<String>,
    pub color: Option<String>,
    pub icon: Option<String>,
    pub order: Option<i64>,
    pub is_active: Option<bool>,
    pub isolated: Option<bool>,
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Tab {
    pub id: String,
    pub space_id: String,
    pub url: String,
    pub title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub favicon: Option<String>,
    pub is_pinned: bool,
    pub order: i64,
    pub last_visited: String,
    pub created_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_audible: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_muted: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_sleeping: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_private: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub group_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CreateTabData {
    pub space_id: String,
    pub url: String,
    pub title: Option<String>,
    pub favicon: Option<String>,
    pub is_pinned: Option<bool>,
    pub order: Option<i64>,
    pub is_private: Option<bool>,
    pub group_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTabData {
    pub url: Option<String>,
    pub title: Option<String>,
    pub favicon: Option<Option<String>>,
    pub is_pinned: Option<bool>,
    pub order: Option<i64>,
    pub space_id: Option<String>,
    pub group_id: Option<Option<String>>,
}

// ---------------------------------------------------------------------------
// Bookmarks
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BookmarkItem {
    pub id: String,
    pub url: String,
    pub title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub favicon: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub space_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub folder: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_reading_list: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_read: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub order: Option<i64>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AddBookmarkData {
    pub url: String,
    pub title: String,
    pub favicon: Option<String>,
    pub space_id: Option<String>,
    pub folder: Option<String>,
    pub is_reading_list: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateBookmarkData {
    pub title: Option<String>,
    pub url: Option<String>,
    pub folder: Option<String>,
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct HistoryEntry {
    pub id: String,
    pub url: String,
    pub title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub favicon: Option<String>,
    pub visited_at: String,
    pub visit_count: i64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub space_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct RecordVisitData {
    pub url: String,
    pub title: Option<String>,
    pub favicon: Option<String>,
    pub space_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct HistoryFilterOptions {
    pub query: Option<String>,
    pub space_id: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
    pub start_date: Option<String>,
    pub end_date: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct HistoryListResult {
    pub entries: Vec<HistoryEntry>,
    pub total: i64,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum HistoryClearRange {
    #[serde(rename = "last-hour")]
    LastHour,
    #[serde(rename = "today")]
    Today,
    #[serde(rename = "last-7-days")]
    Last7Days,
    #[serde(rename = "all")]
    All,
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SpaceNote {
    pub space_id: String,
    pub content: String,
    pub updated_at: String,
}

// ---------------------------------------------------------------------------
// Tab Groups
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TabGroup {
    pub id: String,
    pub space_id: String,
    pub parent_id: Option<String>,
    pub name: String,
    pub color: Option<String>,
    pub collapsed: bool,
    pub order: i64,
    pub open_links_in_group: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CreateTabGroupData {
    pub space_id: String,
    pub name: String,
    pub parent_id: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTabGroupData {
    pub name: Option<String>,
    pub color: Option<Option<String>>,
    pub collapsed: Option<bool>,
    pub parent_id: Option<Option<String>>,
    pub order: Option<i64>,
    pub open_links_in_group: Option<bool>,
}

// ---------------------------------------------------------------------------
// Privacy Shield
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PrivacyShieldPrefs {
    pub ad_blocker_enabled: bool,
    pub tracker_protection: bool,
    pub fingerprint_resistance: bool,
    pub https_only_mode: bool,
    pub dns_over_https: bool,
    pub doh_provider: String,
    pub webrtc_protection: bool,
    pub global_privacy_control: bool,
    pub strip_tracking_params: bool,
    pub block_third_party_cookies: bool,
    pub clear_cache_on_exit: bool,
    pub block_pings: bool,
    pub strict_referrer: bool,
    pub spoof_language: bool,
    pub block_cookie_banners: bool,
    pub proxy_mode: String,
    pub proxy_url: String,
    pub whitelisted_origins: Vec<String>,
}

impl Default for PrivacyShieldPrefs {
    fn default() -> Self {
        Self {
            ad_blocker_enabled: true,
            tracker_protection: true,
            fingerprint_resistance: false,
            https_only_mode: true,
            dns_over_https: true,
            doh_provider: "cloudflare".to_string(),
            webrtc_protection: true,
            global_privacy_control: true,
            strip_tracking_params: true,
            block_third_party_cookies: true,
            clear_cache_on_exit: false,
            block_pings: true,
            strict_referrer: true,
            spoof_language: false,
            block_cookie_banners: true,
            proxy_mode: "off".to_string(),
            proxy_url: String::new(),
            whitelisted_origins: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdatePrivacyShieldPrefs {
    pub ad_blocker_enabled: Option<bool>,
    pub tracker_protection: Option<bool>,
    pub fingerprint_resistance: Option<bool>,
    pub https_only_mode: Option<bool>,
    pub dns_over_https: Option<bool>,
    pub doh_provider: Option<String>,
    pub webrtc_protection: Option<bool>,
    pub global_privacy_control: Option<bool>,
    pub strip_tracking_params: Option<bool>,
    pub block_third_party_cookies: Option<bool>,
    pub clear_cache_on_exit: Option<bool>,
    pub block_pings: Option<bool>,
    pub strict_referrer: Option<bool>,
    pub spoof_language: Option<bool>,
    pub block_cookie_banners: Option<bool>,
    pub proxy_mode: Option<String>,
    pub proxy_url: Option<String>,
    pub whitelisted_origins: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PrivacyStats {
    pub ads_blocked_total: i64,
    pub trackers_blocked_total: i64,
    pub fingerprint_probes_blocked_total: i64,
    pub https_upgrades_total: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PrivacyEngineState {
    pub prefs: PrivacyShieldPrefs,
    pub master_status: String,
    pub stats: PrivacyStats,
}

// ---------------------------------------------------------------------------
// Backup
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ExportBackupOptions {
    pub categories: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupCounts {
    pub spaces: usize,
    pub tabs: usize,
    pub bookmarks: usize,
    pub history: usize,
    pub notes: usize,
    pub has_settings: bool,
    pub has_privacy: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportBackupPayload {
    pub version: i64,
    pub app_name: String,
    pub exported_at: String,
    pub categories: Vec<String>,
    pub counts: BackupCounts,
    pub json: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportBackupResult {
    pub success: bool,
    pub mode: String,
    pub counts: BackupCounts,
}

// ---------------------------------------------------------------------------
// Saved Splits
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SavedSplitPane {
    pub url: String,
    pub title: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SavedSplit {
    pub id: String,
    pub name: String,
    pub primary: SavedSplitPane,
    pub secondary: SavedSplitPane,
    pub ratio: f64,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSplitData {
    pub name: String,
    pub primary: SavedSplitPane,
    pub secondary: SavedSplitPane,
    pub ratio: f64,
}

// ---------------------------------------------------------------------------
// Downloads
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DownloadRecord {
    pub id: String,
    pub filename: String,
    pub save_path: String,
    pub total_bytes: i64,
    pub received_bytes: i64,
    pub state: String,
    pub start_time: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub end_time: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AddDownloadData {
    pub filename: String,
    pub save_path: String,
    pub total_bytes: Option<i64>,
    pub received_bytes: Option<i64>,
    pub state: Option<String>,
    pub start_time: Option<String>,
    pub end_time: Option<String>,
    pub url: Option<String>,
}

// ---------------------------------------------------------------------------
// Settings (mirrored from desktop src/types/api.d.ts)
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub id: String,
    pub user_id: String,
    pub default_search_engine: String,
    pub theme: String,
    pub sidebar_collapsed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub blur_links: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub accent_color: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub accent_preset: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub web_color_scheme: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub smooth_scrolling: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub theme_animations: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub start_page_scene_animations: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub browser_font: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub startup_behavior: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub startup_custom_urls: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub new_tab_page: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub default_zoom: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub auto_archive_duration: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub memory_saver_enabled: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sleep_timeout_minutes: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub new_tabs_on_top: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub auto_mini_player: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub favorites_bar: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub spellcheck: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub safe_browsing: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub auto_update: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub search_suggestions: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ask_where_to_save: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub language: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub translate_to: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub app_icon: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub shortcuts: Option<HashMap<String, Vec<String>>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub spellcheck_languages: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub download_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub open_folder_on_download: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tab_layout: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ai_model: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateSettingsData {
    pub default_search_engine: Option<String>,
    pub theme: Option<String>,
    pub sidebar_collapsed: Option<bool>,
    pub blur_links: Option<bool>,
    pub accent_color: Option<String>,
    pub accent_preset: Option<String>,
    pub web_color_scheme: Option<String>,
    pub smooth_scrolling: Option<bool>,
    pub theme_animations: Option<bool>,
    pub start_page_scene_animations: Option<bool>,
    pub browser_font: Option<String>,
    pub startup_behavior: Option<String>,
    pub startup_custom_urls: Option<Vec<String>>,
    pub new_tab_page: Option<String>,
    pub default_zoom: Option<i64>,
    pub auto_archive_duration: Option<String>,
    pub memory_saver_enabled: Option<bool>,
    pub sleep_timeout_minutes: Option<i64>,
    pub new_tabs_on_top: Option<bool>,
    pub auto_mini_player: Option<bool>,
    pub favorites_bar: Option<String>,
    pub spellcheck: Option<bool>,
    pub safe_browsing: Option<bool>,
    pub auto_update: Option<bool>,
    pub search_suggestions: Option<bool>,
    pub ask_where_to_save: Option<bool>,
    pub language: Option<String>,
    pub translate_to: Option<String>,
    pub app_icon: Option<String>,
    pub shortcuts: Option<HashMap<String, Vec<String>>>,
    pub spellcheck_languages: Option<Vec<String>>,
    pub download_path: Option<String>,
    pub open_folder_on_download: Option<bool>,
    pub tab_layout: Option<String>,
    pub ai_model: Option<String>,
}
