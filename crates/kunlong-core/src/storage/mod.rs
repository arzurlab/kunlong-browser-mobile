pub mod backup;
pub mod bookmarks;
pub mod downloads;
pub mod groups;
pub mod history;
pub mod notes;
pub mod privacy;
pub mod settings;
pub mod spaces;
pub mod splits;
pub mod tabs;

use chrono::Utc;
use rusqlite::Connection;
use std::path::Path;
use std::sync::{Mutex, MutexGuard};
use thiserror::Error;

pub const DEFAULT_USER_ID: &str = "local-user";

#[derive(Debug, Error)]
pub enum CoreError {
    #[error("SQLite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("Lock poisoned")]
    LockPoisoned,
    #[error("Not found: {0}")]
    NotFound(String),
    #[error("Invalid input: {0}")]
    InvalidInput(String),
}

pub type CoreResult<T> = Result<T, CoreError>;

/// Thread-safe SQLite database handle backing Kunlong Browser's shared state.
pub struct Database {
    conn: Mutex<Connection>,
}

impl Database {
    /// Open (or create) a persistent SQLite database at `path`.
    pub fn open<P: AsRef<Path>>(path: P) -> CoreResult<Self> {
        let path = path.as_ref();
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)?;
            }
        }
        let conn = Connection::open(path)?;
        let _ = conn.pragma_update(None, "journal_mode", "WAL");
        conn.pragma_update(None, "foreign_keys", "ON")?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init_schema()?;
        Ok(db)
    }

    /// Open an isolated in-memory SQLite database (useful for tests).
    pub fn open_in_memory() -> CoreResult<Self> {
        let conn = Connection::open_in_memory()?;
        conn.pragma_update(None, "foreign_keys", "ON")?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init_schema()?;
        Ok(db)
    }

    pub(crate) fn lock(&self) -> CoreResult<MutexGuard<'_, Connection>> {
        self.conn.lock().map_err(|_| CoreError::LockPoisoned)
    }

    fn init_schema(&self) -> CoreResult<()> {
        let conn = self.lock()?;
        conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS spaces (
                id          TEXT PRIMARY KEY,
                user_id     TEXT NOT NULL,
                name        TEXT NOT NULL,
                color       TEXT NOT NULL,
                icon        TEXT NOT NULL,
                sort_order  INTEGER NOT NULL DEFAULT 0,
                is_active   INTEGER NOT NULL DEFAULT 0,
                isolated    INTEGER,
                created_at  TEXT NOT NULL,
                updated_at  TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS tabs (
                id           TEXT PRIMARY KEY,
                space_id     TEXT NOT NULL,
                url          TEXT NOT NULL,
                title        TEXT NOT NULL,
                favicon      TEXT,
                is_pinned    INTEGER NOT NULL DEFAULT 0,
                sort_order   INTEGER NOT NULL DEFAULT 0,
                last_visited TEXT NOT NULL,
                created_at   TEXT NOT NULL,
                is_audible   INTEGER,
                is_muted     INTEGER,
                is_sleeping  INTEGER,
                is_private   INTEGER,
                group_id     TEXT,
                FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_tabs_space_order ON tabs(space_id, sort_order);

            CREATE TABLE IF NOT EXISTS bookmark_folders (
                name       TEXT PRIMARY KEY,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS bookmarks (
                id              TEXT PRIMARY KEY,
                url             TEXT NOT NULL,
                title           TEXT NOT NULL,
                favicon         TEXT,
                space_id        TEXT,
                folder          TEXT,
                is_reading_list INTEGER,
                is_read         INTEGER,
                sort_order      INTEGER,
                created_at      TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_bookmarks_url ON bookmarks(url);

            CREATE TABLE IF NOT EXISTS history (
                id          TEXT PRIMARY KEY,
                url         TEXT NOT NULL UNIQUE,
                title       TEXT NOT NULL,
                favicon     TEXT,
                visited_at  TEXT NOT NULL,
                visit_count INTEGER NOT NULL DEFAULT 1,
                space_id    TEXT
            );

            CREATE INDEX IF NOT EXISTS idx_history_visited_at ON history(visited_at DESC);

            CREATE TABLE IF NOT EXISTS notes (
                space_id   TEXT PRIMARY KEY,
                content    TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
                id                          TEXT PRIMARY KEY,
                user_id                     TEXT NOT NULL,
                default_search_engine       TEXT NOT NULL,
                theme                       TEXT NOT NULL,
                sidebar_collapsed           INTEGER NOT NULL DEFAULT 0,
                blur_links                  INTEGER,
                accent_color                TEXT,
                accent_preset               TEXT,
                web_color_scheme            TEXT,
                smooth_scrolling            INTEGER,
                theme_animations            INTEGER,
                start_page_scene_animations INTEGER,
                browser_font                TEXT,
                startup_behavior            TEXT,
                startup_custom_urls         TEXT,
                new_tab_page                TEXT,
                default_zoom                INTEGER,
                auto_archive_duration       TEXT,
                memory_saver_enabled        INTEGER,
                sleep_timeout_minutes       INTEGER,
                new_tabs_on_top             INTEGER,
                auto_mini_player            INTEGER,
                favorites_bar               TEXT,
                spellcheck                  INTEGER,
                safe_browsing               INTEGER,
                auto_update                 INTEGER,
                search_suggestions          INTEGER,
                ask_where_to_save           INTEGER,
                language                    TEXT,
                translate_to                TEXT,
                app_icon                    TEXT,
                shortcuts                   TEXT,
                spellcheck_languages        TEXT,
                download_path               TEXT,
                open_folder_on_download     INTEGER,
                tab_layout                  TEXT,
                ai_model                    TEXT,
                updated_at                  TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS saved_splits (
                id              TEXT PRIMARY KEY,
                name            TEXT NOT NULL,
                primary_url     TEXT NOT NULL,
                primary_title   TEXT NOT NULL,
                secondary_url   TEXT NOT NULL,
                secondary_title TEXT NOT NULL,
                ratio           REAL NOT NULL DEFAULT 0.5,
                created_at      TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS downloads (
                id             TEXT PRIMARY KEY,
                filename       TEXT NOT NULL,
                save_path      TEXT NOT NULL,
                total_bytes    INTEGER NOT NULL DEFAULT 0,
                received_bytes INTEGER NOT NULL DEFAULT 0,
                state          TEXT NOT NULL,
                start_time     TEXT NOT NULL,
                end_time       TEXT,
                url            TEXT
            );

            CREATE INDEX IF NOT EXISTS idx_downloads_start_time ON downloads(start_time DESC);

            CREATE TABLE IF NOT EXISTS tab_groups (
                id                  TEXT PRIMARY KEY,
                space_id            TEXT NOT NULL,
                parent_id           TEXT,
                name                TEXT NOT NULL,
                color               TEXT,
                collapsed           INTEGER NOT NULL DEFAULT 0,
                sort_order          INTEGER NOT NULL DEFAULT 0,
                open_links_in_group INTEGER NOT NULL DEFAULT 0,
                created_at          TEXT NOT NULL,
                FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_tab_groups_space_order ON tab_groups(space_id, sort_order);

            CREATE TABLE IF NOT EXISTS privacy_state (
                id         TEXT PRIMARY KEY,
                prefs_json TEXT NOT NULL,
                stats_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            "#,
        )?;
        // Migrate existing databases created before newer settings columns were added.
        let existing_cols: Vec<String> = conn
            .prepare("PRAGMA table_info(settings)")?
            .query_map([], |row| row.get::<_, String>(1))?
            .filter_map(Result::ok)
            .collect();
        let migrations: &[(&str, &str)] = &[
            ("accent_color", "TEXT"),
            ("smooth_scrolling", "INTEGER"),
            ("theme_animations", "INTEGER"),
            ("start_page_scene_animations", "INTEGER"),
            ("browser_font", "TEXT"),
            ("startup_behavior", "TEXT"),
            ("startup_custom_urls", "TEXT"),
            ("new_tab_page", "TEXT"),
            ("default_zoom", "INTEGER"),
            ("auto_archive_duration", "TEXT"),
            ("memory_saver_enabled", "INTEGER"),
            ("sleep_timeout_minutes", "INTEGER"),
            ("new_tabs_on_top", "INTEGER"),
            ("auto_mini_player", "INTEGER"),
            ("favorites_bar", "TEXT"),
            ("spellcheck", "INTEGER"),
            ("auto_update", "INTEGER"),
            ("search_suggestions", "INTEGER"),
            ("ask_where_to_save", "INTEGER"),
            ("translate_to", "TEXT"),
            ("app_icon", "TEXT"),
            ("shortcuts", "TEXT"),
            ("spellcheck_languages", "TEXT"),
            ("download_path", "TEXT"),
            ("open_folder_on_download", "INTEGER"),
            ("tab_layout", "TEXT"),
            ("ai_model", "TEXT"),
        ];
        for (col, sql_type) in migrations {
            if !existing_cols.iter().any(|c| c == col) {
                conn.execute(
                    &format!("ALTER TABLE settings ADD COLUMN {col} {sql_type}"),
                    [],
                )?;
            }
        }
        Ok(())
    }
}

pub(crate) fn now_iso() -> String {
    Utc::now().to_rfc3339()
}

pub(crate) fn bool_to_int(value: bool) -> i64 {
    if value {
        1
    } else {
        0
    }
}

pub(crate) fn opt_bool_to_int(value: Option<bool>) -> Option<i64> {
    value.map(bool_to_int)
}

pub(crate) fn int_to_opt_bool(value: Option<i64>) -> Option<bool> {
    value.map(|v| v != 0)
}
