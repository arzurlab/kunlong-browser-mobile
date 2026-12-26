use kunlong_core::{
    AddBookmarkData, AddDownloadData, BookmarkItem, CreateSpaceData, CreateTabData,
    CreateTabGroupData, Database, DownloadRecord, ExportBackupOptions, ExportBackupPayload,
    HistoryClearRange, HistoryEntry, HistoryFilterOptions, HistoryListResult, ImportBackupResult,
    PrivacyEngineState, RecordVisitData, SaveSplitData, SavedSplit, Settings, Space, Tab, TabGroup,
    UpdateBookmarkData, UpdatePrivacyShieldPrefs, UpdateSettingsData, UpdateSpaceData,
    UpdateTabData, UpdateTabGroupData,
};
use std::sync::Arc;
#[cfg(desktop)]
use std::sync::Mutex;
use tauri::{Manager, State};

#[cfg(desktop)]
#[derive(Default)]
pub struct BrowserViewState {
    pub last_url: Option<String>,
    pub last_bounds: Option<(f64, f64, f64, f64)>,
    pub last_visible: Option<bool>,
}

pub struct AppState {
    pub db: Arc<Database>,
    #[cfg(desktop)]
    pub browser_view: Mutex<BrowserViewState>,
}

#[cfg(desktop)]
const BROWSER_VIEW_LABEL: &str = "browser-view";

#[cfg(desktop)]
#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct BrowserNavEvent {
    url: String,
    finished: bool,
}

fn map_err(err: kunlong_core::CoreError) -> String {
    err.to_string()
}

// ---------------------------------------------------------------------------
// Native Child Browser Webview (desktop dev/preview)
// ---------------------------------------------------------------------------

#[tauri::command]
fn browser_webview_supported() -> bool {
    cfg!(desktop)
}

#[cfg(desktop)]
fn parse_allowed_http_url(raw: &str) -> Result<tauri::Url, String> {
    let parsed = tauri::Url::parse(raw).map_err(|e| format!("Invalid URL: {e}"))?;
    match parsed.scheme() {
        "http" | "https" => Ok(parsed),
        other => Err(format!("Unsupported URL scheme: {other}")),
    }
}

#[cfg(desktop)]
fn hide_child_webview(app: &tauri::AppHandle, webview: &tauri::Webview) {
    use tauri::{LogicalPosition, LogicalSize, Rect};
    let wv = webview.clone();
    let res = app.run_on_main_thread(move || {
        if let Err(e) = wv.hide() {
            eprintln!("[browser-view] hide() failed: {e}");
        }
        // On Windows WebView2, a child webview can remain composited above the
        // parent DOM even after hide(). Collapse and park it off-screen so it
        // can never occlude StartPage or modal sheets.
        let zero_bounds = Rect {
            position: LogicalPosition::new(-10000.0, -10000.0).into(),
            size: LogicalSize::new(0.0, 0.0).into(),
        };
        if let Err(e) = wv.set_bounds(zero_bounds) {
            eprintln!("[browser-view] set_bounds(0x0) failed ({e}); trying 1x1 off-screen");
            let tiny_bounds = Rect {
                position: LogicalPosition::new(-10000.0, -10000.0).into(),
                size: LogicalSize::new(1.0, 1.0).into(),
            };
            if let Err(e2) = wv.set_bounds(tiny_bounds) {
                eprintln!("[browser-view] set_bounds(1x1 off-screen) failed: {e2}");
            }
        }
        if let Err(e) = wv.hide() {
            eprintln!("[browser-view] second hide() failed: {e}");
        }
    });
    if let Err(e) = res {
        eprintln!("[browser-view] run_on_main_thread(hide) failed: {e}");
        let _ = webview.hide();
    }
}

#[cfg(desktop)]
#[allow(clippy::too_many_arguments)]
#[tauri::command]
async fn browser_webview_sync(
    app: tauri::AppHandle,
    window: tauri::WebviewWindow,
    state: State<'_, AppState>,
    url: String,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    visible: bool,
) -> Result<bool, String> {
    use tauri::webview::{PageLoadEvent, WebviewBuilder};
    use tauri::{Emitter, LogicalPosition, LogicalSize, Rect, WebviewUrl};

    if !visible || width <= 0.0 || height <= 0.0 {
        if let Ok(mut bv) = state.browser_view.lock() {
            bv.last_visible = Some(false);
            bv.last_bounds = None;
        }
        if let Some(webview) = app.get_webview(BROWSER_VIEW_LABEL) {
            hide_child_webview(&app, &webview);
        }
        return Ok(true);
    }

    let parsed_url = parse_allowed_http_url(&url)?;
    let normalized = parsed_url.as_str().to_string();
    let next_bounds = (x, y, width, height);

    if let Some(webview) = app.get_webview(BROWSER_VIEW_LABEL) {
        let (should_bounds, should_navigate, should_show) = {
            let bv = state
                .browser_view
                .lock()
                .map_err(|_| "browser view state lock poisoned".to_string())?;
            let sb = bv.last_bounds != Some(next_bounds);
            let sn = bv.last_url.as_deref() != Some(normalized.as_str());
            let ss = bv.last_visible != Some(true);
            (sb, sn, ss)
        };

        {
            let mut bv = state
                .browser_view
                .lock()
                .map_err(|_| "browser view state lock poisoned".to_string())?;
            if should_bounds {
                bv.last_bounds = Some(next_bounds);
            }
            if should_navigate {
                bv.last_url = Some(normalized.clone());
            }
            if should_show {
                bv.last_visible = Some(true);
            }
        }

        let wv = webview.clone();
        let nav_url = parsed_url.clone();
        app.run_on_main_thread(move || {
            // Restore bounds FIRST so WebView2 moves back from off-screen
            // before show() makes it visible again.
            if should_bounds {
                let bounds = Rect {
                    position: LogicalPosition::new(x, y).into(),
                    size: LogicalSize::new(width, height).into(),
                };
                if let Err(e) = wv.set_bounds(bounds) {
                    eprintln!("[browser-view] set_bounds({x},{y},{width},{height}) failed: {e}");
                }
            }
            if should_navigate {
                if let Err(e) = wv.navigate(nav_url) {
                    eprintln!("[browser-view] navigate() failed: {e}");
                }
            }
            if should_show {
                if let Err(e) = wv.show() {
                    eprintln!("[browser-view] show() failed: {e}");
                }
            }
        })
        .map_err(|e| e.to_string())?;
        return Ok(true);
    }

    {
        let mut bv = state
            .browser_view
            .lock()
            .map_err(|_| "browser view state lock poisoned".to_string())?;
        bv.last_url = Some(normalized);
        bv.last_bounds = Some(next_bounds);
        bv.last_visible = Some(true);
    }

    let builder = WebviewBuilder::new(BROWSER_VIEW_LABEL, WebviewUrl::External(parsed_url))
        .on_page_load(|webview, payload| {
            let next_url = payload.url().as_str().to_string();
            let app_handle = webview.app_handle();
            let is_hidden = if let Some(app_state) = app_handle.try_state::<AppState>() {
                if let Ok(mut bv) = app_state.browser_view.lock() {
                    if bv.last_visible == Some(false) {
                        true
                    } else {
                        bv.last_url = Some(next_url.clone());
                        false
                    }
                } else {
                    false
                }
            } else {
                false
            };
            if is_hidden {
                return;
            }
            let finished = matches!(payload.event(), PageLoadEvent::Finished);
            let _ = app_handle.emit_to(
                "main",
                "browser-navigation",
                BrowserNavEvent {
                    url: next_url,
                    finished,
                },
            );
        });

    let parent_window = window.as_ref().window().clone();
    let created = parent_window
        .add_child(
            builder,
            LogicalPosition::new(x, y),
            LogicalSize::new(width, height),
        )
        .map_err(|e| e.to_string())?;

    // Guard against a hide request that raced while add_child was running.
    let should_hide_after_create = state
        .browser_view
        .lock()
        .map(|bv| bv.last_visible == Some(false))
        .unwrap_or(false);
    if should_hide_after_create {
        if let Ok(mut bv) = state.browser_view.lock() {
            bv.last_bounds = None;
        }
        hide_child_webview(&app, &created);
    }

    Ok(true)
}

#[cfg(not(desktop))]
#[allow(clippy::too_many_arguments)]
#[tauri::command]
async fn browser_webview_sync(
    _url: String,
    _x: f64,
    _y: f64,
    _width: f64,
    _height: f64,
    _visible: bool,
) -> Result<bool, String> {
    Ok(false)
}

#[cfg(desktop)]
#[tauri::command]
fn browser_webview_reload(app: tauri::AppHandle) -> Result<bool, String> {
    if let Some(webview) = app.get_webview(BROWSER_VIEW_LABEL) {
        webview.reload().map_err(|e| e.to_string())?;
        return Ok(true);
    }
    Ok(false)
}

#[cfg(not(desktop))]
#[tauri::command]
fn browser_webview_reload() -> Result<bool, String> {
    Ok(false)
}

#[cfg(desktop)]
#[tauri::command]
fn browser_webview_set_visible(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    visible: bool,
) -> Result<bool, String> {
    if let Ok(mut bv) = state.browser_view.lock() {
        bv.last_visible = Some(visible);
        if !visible {
            bv.last_bounds = None;
        }
    }
    if let Some(webview) = app.get_webview(BROWSER_VIEW_LABEL) {
        if visible {
            let wv = webview.clone();
            app.run_on_main_thread(move || {
                if let Err(e) = wv.show() {
                    eprintln!("[browser-view] show() failed: {e}");
                }
            })
            .map_err(|e| e.to_string())?;
        } else {
            hide_child_webview(&app, &webview);
        }
        return Ok(true);
    }
    Ok(false)
}

#[cfg(not(desktop))]
#[tauri::command]
fn browser_webview_set_visible(_visible: bool) -> Result<bool, String> {
    Ok(false)
}

// ---------------------------------------------------------------------------
// App Info
// ---------------------------------------------------------------------------

#[tauri::command]
fn core_version() -> String {
    kunlong_core::core_version().to_string()
}

// ---------------------------------------------------------------------------
// Bookmarks
// ---------------------------------------------------------------------------

#[tauri::command]
fn bookmarks_list(state: State<'_, AppState>) -> Result<Vec<BookmarkItem>, String> {
    state.db.list_bookmarks().map_err(map_err)
}

#[tauri::command]
fn bookmarks_add(state: State<'_, AppState>, data: AddBookmarkData) -> Result<BookmarkItem, String> {
    state.db.add_bookmark(data).map_err(map_err)
}

#[tauri::command]
fn bookmarks_delete(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.delete_bookmark(&id).map_err(map_err)
}

#[tauri::command]
fn bookmarks_delete_by_url(state: State<'_, AppState>, url: String) -> Result<bool, String> {
    state.db.delete_bookmark_by_url(&url).map_err(map_err)
}

#[tauri::command]
fn bookmarks_toggle_read(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.toggle_bookmark_read(&id).map_err(map_err)
}

#[tauri::command]
fn bookmarks_is_bookmarked(state: State<'_, AppState>, url: String) -> Result<bool, String> {
    state.db.is_bookmarked(&url).map_err(map_err)
}

#[tauri::command]
fn bookmarks_update(
    state: State<'_, AppState>,
    id: String,
    data: UpdateBookmarkData,
) -> Result<Option<BookmarkItem>, String> {
    state.db.update_bookmark(&id, data).map_err(map_err)
}

#[tauri::command]
fn bookmarks_folders(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    state.db.bookmark_folders().map_err(map_err)
}

#[tauri::command]
fn bookmarks_create_folder(state: State<'_, AppState>, folder: String) -> Result<bool, String> {
    state.db.create_bookmark_folder(&folder).map_err(map_err)
}

#[tauri::command]
fn bookmarks_delete_folder(state: State<'_, AppState>, folder: String) -> Result<i64, String> {
    state.db.delete_bookmark_folder(&folder).map_err(map_err)
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

#[tauri::command]
fn history_record_visit(
    state: State<'_, AppState>,
    data: RecordVisitData,
) -> Result<Option<HistoryEntry>, String> {
    state.db.record_visit(data).map_err(map_err)
}

#[tauri::command]
fn history_get(
    state: State<'_, AppState>,
    options: Option<HistoryFilterOptions>,
) -> Result<HistoryListResult, String> {
    state.db.get_history(options).map_err(map_err)
}

#[tauri::command]
fn history_search(
    state: State<'_, AppState>,
    query: String,
    limit: Option<i64>,
) -> Result<Vec<HistoryEntry>, String> {
    state.db.search_history(&query, limit).map_err(map_err)
}

#[tauri::command]
fn history_delete_item(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.delete_history_item(&id).map_err(map_err)
}

#[tauri::command]
fn history_delete_by_url(state: State<'_, AppState>, url: String) -> Result<bool, String> {
    state.db.delete_history_by_url(&url).map_err(map_err)
}

#[tauri::command]
fn history_clear(
    state: State<'_, AppState>,
    range: Option<HistoryClearRange>,
) -> Result<bool, String> {
    state.db.clear_history(range).map_err(map_err)
}

// ---------------------------------------------------------------------------
// Spaces
// ---------------------------------------------------------------------------

#[tauri::command]
fn spaces_list(state: State<'_, AppState>) -> Result<Vec<Space>, String> {
    state.db.list_spaces().map_err(map_err)
}

#[tauri::command]
fn spaces_create(state: State<'_, AppState>, data: CreateSpaceData) -> Result<Space, String> {
    state.db.create_space(data).map_err(map_err)
}

#[tauri::command]
fn spaces_update(
    state: State<'_, AppState>,
    id: String,
    data: UpdateSpaceData,
) -> Result<Space, String> {
    state.db.update_space(&id, data).map_err(map_err)
}

#[tauri::command]
fn spaces_remove(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.remove_space(&id).map_err(map_err)
}

#[tauri::command]
fn spaces_set_active(state: State<'_, AppState>, id: String) -> Result<Space, String> {
    state.db.set_active_space(&id).map_err(map_err)
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

#[tauri::command]
fn tabs_list(state: State<'_, AppState>, space_id: String) -> Result<Vec<Tab>, String> {
    state.db.list_tabs(&space_id).map_err(map_err)
}

#[tauri::command]
fn tabs_create(state: State<'_, AppState>, data: CreateTabData) -> Result<Tab, String> {
    state.db.create_tab(data).map_err(map_err)
}

#[tauri::command]
fn tabs_update(
    state: State<'_, AppState>,
    id: String,
    data: UpdateTabData,
) -> Result<Tab, String> {
    state.db.update_tab(&id, data).map_err(map_err)
}

#[tauri::command]
fn tabs_remove(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.remove_tab(&id).map_err(map_err)
}

#[tauri::command]
fn tabs_reorder(
    state: State<'_, AppState>,
    space_id: String,
    ordered_ids: Vec<String>,
) -> Result<Vec<Tab>, String> {
    state.db.reorder_tabs(&space_id, &ordered_ids).map_err(map_err)
}

// ---------------------------------------------------------------------------
// Notes & Settings
// ---------------------------------------------------------------------------

#[tauri::command]
fn notes_get(state: State<'_, AppState>, space_id: String) -> Result<String, String> {
    state.db.get_note(&space_id).map_err(map_err)
}

#[tauri::command]
fn notes_save(
    state: State<'_, AppState>,
    space_id: String,
    content: String,
) -> Result<bool, String> {
    state.db.save_note(&space_id, &content).map_err(map_err)
}

#[tauri::command]
fn settings_get(state: State<'_, AppState>) -> Result<Settings, String> {
    state.db.get_settings().map_err(map_err)
}

#[tauri::command]
fn settings_update(
    state: State<'_, AppState>,
    data: UpdateSettingsData,
) -> Result<Settings, String> {
    state.db.update_settings(data).map_err(map_err)
}

#[tauri::command]
fn settings_reset(state: State<'_, AppState>) -> Result<Settings, String> {
    state.db.reset_settings().map_err(map_err)
}

// ---------------------------------------------------------------------------
// Tab Groups
// ---------------------------------------------------------------------------

#[tauri::command]
fn groups_list(state: State<'_, AppState>, space_id: String) -> Result<Vec<TabGroup>, String> {
    state.db.list_tab_groups(&space_id).map_err(map_err)
}

#[tauri::command]
fn groups_create(state: State<'_, AppState>, data: CreateTabGroupData) -> Result<TabGroup, String> {
    state.db.create_tab_group(data).map_err(map_err)
}

#[tauri::command]
fn groups_update(
    state: State<'_, AppState>,
    id: String,
    data: UpdateTabGroupData,
) -> Result<TabGroup, String> {
    state.db.update_tab_group(&id, data).map_err(map_err)
}

#[tauri::command]
fn groups_remove(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.remove_tab_group(&id).map_err(map_err)
}

// ---------------------------------------------------------------------------
// Privacy Shield
// ---------------------------------------------------------------------------

#[tauri::command]
fn privacy_get_state(state: State<'_, AppState>) -> Result<PrivacyEngineState, String> {
    state.db.get_privacy_state().map_err(map_err)
}

#[tauri::command]
fn privacy_update_prefs(
    state: State<'_, AppState>,
    data: UpdatePrivacyShieldPrefs,
) -> Result<PrivacyEngineState, String> {
    state.db.update_privacy_prefs(data).map_err(map_err)
}

#[tauri::command]
fn privacy_toggle_whitelist(
    state: State<'_, AppState>,
    origin: String,
) -> Result<PrivacyEngineState, String> {
    state.db.toggle_privacy_whitelist(&origin).map_err(map_err)
}

#[tauri::command]
fn privacy_reset_stats(state: State<'_, AppState>) -> Result<PrivacyEngineState, String> {
    state.db.reset_privacy_stats().map_err(map_err)
}

// ---------------------------------------------------------------------------
// Saved Splits
// ---------------------------------------------------------------------------

#[tauri::command]
fn splits_list(state: State<'_, AppState>) -> Result<Vec<SavedSplit>, String> {
    state.db.list_saved_splits().map_err(map_err)
}

#[tauri::command]
fn splits_save(state: State<'_, AppState>, data: SaveSplitData) -> Result<SavedSplit, String> {
    state.db.save_split(data).map_err(map_err)
}

#[tauri::command]
fn splits_remove(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.remove_saved_split(&id).map_err(map_err)
}

// ---------------------------------------------------------------------------
// Downloads
// ---------------------------------------------------------------------------

#[tauri::command]
fn downloads_list(state: State<'_, AppState>) -> Result<Vec<DownloadRecord>, String> {
    state.db.list_downloads().map_err(map_err)
}

#[tauri::command]
fn downloads_add(
    state: State<'_, AppState>,
    data: AddDownloadData,
) -> Result<DownloadRecord, String> {
    state.db.add_download(data).map_err(map_err)
}

#[tauri::command]
fn downloads_remove(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.db.remove_download(&id).map_err(map_err)
}

#[tauri::command]
fn downloads_clear(state: State<'_, AppState>) -> Result<bool, String> {
    state.db.clear_downloads().map_err(map_err)
}

// ---------------------------------------------------------------------------
// Backup Export / Import
// ---------------------------------------------------------------------------

#[tauri::command]
fn backup_export(
    state: State<'_, AppState>,
    options: Option<ExportBackupOptions>,
) -> Result<ExportBackupPayload, String> {
    state
        .db
        .export_backup(options.unwrap_or_default())
        .map_err(map_err)
}

#[tauri::command]
fn backup_import(
    state: State<'_, AppState>,
    raw_json: String,
    mode: String,
) -> Result<ImportBackupResult, String> {
    state.db.import_backup(&raw_json, &mode).map_err(map_err)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("failed to resolve app data directory");
            let db_path = app_data_dir.join("kunlong.db");
            let db = Database::open(&db_path).expect("failed to initialize Kunlong SQLite database");

            // Ensure a default space exists on first launch.
            if db.list_spaces().map(|s| s.is_empty()).unwrap_or(false) {
                let _ = db.create_space(CreateSpaceData {
                    name: "Personal".to_string(),
                    color: Some("#3b82f6".to_string()),
                    icon: Some("globe".to_string()),
                    initial_url: Some("https://duckduckgo.com".to_string()),
                    initial_title: Some("DuckDuckGo".to_string()),
                    ..Default::default()
                });
            }

            #[cfg(debug_assertions)]
            eprintln!("[kunlong-dev] SQLite ready at {}", db_path.display());

            app.manage(AppState {
                db: Arc::new(db),
                #[cfg(desktop)]
                browser_view: Mutex::new(BrowserViewState::default()),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            core_version,
            browser_webview_supported,
            browser_webview_sync,
            browser_webview_reload,
            browser_webview_set_visible,
            bookmarks_list,
            bookmarks_add,
            bookmarks_delete,
            bookmarks_delete_by_url,
            bookmarks_toggle_read,
            bookmarks_is_bookmarked,
            bookmarks_update,
            bookmarks_folders,
            bookmarks_create_folder,
            bookmarks_delete_folder,
            history_record_visit,
            history_get,
            history_search,
            history_delete_item,
            history_delete_by_url,
            history_clear,
            spaces_list,
            spaces_create,
            spaces_update,
            spaces_remove,
            spaces_set_active,
            tabs_list,
            tabs_create,
            tabs_update,
            tabs_remove,
            tabs_reorder,
            notes_get,
            notes_save,
            settings_get,
            settings_update,
            settings_reset,
            groups_list,
            groups_create,
            groups_update,
            groups_remove,
            privacy_get_state,
            privacy_update_prefs,
            privacy_toggle_whitelist,
            privacy_reset_stats,
            splits_list,
            splits_save,
            splits_remove,
            downloads_list,
            downloads_add,
            downloads_remove,
            downloads_clear,
            backup_export,
            backup_import,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Kunlong Mobile");
}

#[cfg(all(test, desktop))]
mod tests {
    use super::*;

    #[test]
    fn parse_allowed_http_url_accepts_http_and_https() {
        assert!(parse_allowed_http_url("https://www.youtube.com/").is_ok());
        assert!(parse_allowed_http_url("http://example.com:8080/path?q=1").is_ok());
    }

    #[test]
    fn parse_allowed_http_url_rejects_non_http_schemes() {
        assert!(parse_allowed_http_url("kunlong://start").is_err());
        assert!(parse_allowed_http_url("javascript:alert(1)").is_err());
        assert!(parse_allowed_http_url("file:///C:/Windows/System32").is_err());
        assert!(parse_allowed_http_url("not a url").is_err());
    }

    #[test]
    fn browser_view_state_defaults_cleanly() {
        let state = BrowserViewState::default();
        assert_eq!(state.last_url, None);
        assert_eq!(state.last_bounds, None);
        assert_eq!(state.last_visible, None);
    }
}
