use kunlong_core::{
    AddBookmarkData, CreateSpaceData, CreateTabData, Database, HistoryClearRange,
    HistoryFilterOptions, HistoryListResult, RecordVisitData, Settings, Space, Tab,
    UpdateBookmarkData, UpdateSettingsData, UpdateSpaceData, UpdateTabData, BookmarkItem,
    HistoryEntry,
};
use std::sync::Arc;
use tauri::{Manager, State};

pub struct AppState {
    pub db: Arc<Database>,
}

fn map_err(err: kunlong_core::CoreError) -> String {
    err.to_string()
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

            app.manage(AppState { db: Arc::new(db) });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            core_version,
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running Kunlong Mobile");
}
