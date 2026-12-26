use super::{bool_to_int, now_iso, opt_bool_to_int, CoreError, CoreResult, Database};
use crate::models::{
    BackupCounts, BookmarkItem, ExportBackupOptions, ExportBackupPayload, HistoryEntry,
    ImportBackupResult, PrivacyShieldPrefs, Settings, Space, SpaceNote, Tab,
};
use rusqlite::params;
use serde::{Deserialize, Serialize};

const BACKUP_VERSION: i64 = 1;

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct BackupDocument {
    version: i64,
    app_name: String,
    exported_at: String,
    categories: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    settings: Option<Settings>,
    #[serde(skip_serializing_if = "Option::is_none")]
    privacy: Option<PrivacyShieldPrefs>,
    #[serde(skip_serializing_if = "Option::is_none")]
    spaces: Option<Vec<Space>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    tabs: Option<Vec<Tab>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    bookmarks: Option<Vec<BookmarkItem>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    history: Option<Vec<HistoryEntry>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    notes: Option<Vec<SpaceNote>>,
}

impl Database {
    pub fn export_backup(&self, options: ExportBackupOptions) -> CoreResult<ExportBackupPayload> {
        let categories = options.categories.unwrap_or_else(|| {
            vec![
                "settings".into(),
                "privacy".into(),
                "spaces".into(),
                "tabs".into(),
                "bookmarks".into(),
                "history".into(),
                "notes".into(),
            ]
        });
        let has = |name: &str| categories.iter().any(|c| c == name);

        let settings = if has("settings") {
            Some(self.get_settings()?)
        } else {
            None
        };
        let privacy = if has("privacy") {
            Some(self.get_privacy_state()?.prefs)
        } else {
            None
        };
        let spaces = if has("spaces") || has("tabs") {
            Some(self.list_spaces()?)
        } else {
            None
        };
        let mut tabs_out = Vec::new();
        if has("tabs") {
            if let Some(ref sp_list) = spaces {
                for sp in sp_list {
                    tabs_out.extend(self.list_tabs(&sp.id)?);
                }
            }
        }
        let tabs = if has("tabs") { Some(tabs_out) } else { None };
        let bookmarks = if has("bookmarks") {
            Some(self.list_bookmarks()?)
        } else {
            None
        };
        let history = if has("history") {
            Some(self.get_history(None)?.entries)
        } else {
            None
        };
        let notes = if has("notes") {
            let conn = self.lock()?;
            let mut stmt =
                conn.prepare("SELECT space_id, content, updated_at FROM notes ORDER BY space_id")?;
            let list = stmt
                .query_map([], |row| {
                    Ok(SpaceNote {
                        space_id: row.get(0)?,
                        content: row.get(1)?,
                        updated_at: row.get(2)?,
                    })
                })?
                .collect::<Result<Vec<_>, _>>()?;
            Some(list)
        } else {
            None
        };

        let counts = BackupCounts {
            spaces: spaces.as_ref().map_or(0, Vec::len),
            tabs: tabs.as_ref().map_or(0, Vec::len),
            bookmarks: bookmarks.as_ref().map_or(0, Vec::len),
            history: history.as_ref().map_or(0, Vec::len),
            notes: notes.as_ref().map_or(0, Vec::len),
            has_settings: settings.is_some(),
            has_privacy: privacy.is_some(),
        };

        let exported_at = now_iso();
        let doc = BackupDocument {
            version: BACKUP_VERSION,
            app_name: "Kunlong Browser".to_string(),
            exported_at: exported_at.clone(),
            categories: categories.clone(),
            settings,
            privacy,
            spaces,
            tabs,
            bookmarks,
            history,
            notes,
        };
        let json = serde_json::to_string_pretty(&doc)
            .map_err(|e| CoreError::InvalidInput(format!("Failed to serialize backup: {e}")))?;

        Ok(ExportBackupPayload {
            version: BACKUP_VERSION,
            app_name: doc.app_name,
            exported_at,
            categories,
            counts,
            json,
        })
    }

    pub fn import_backup(&self, raw_json: &str, mode: &str) -> CoreResult<ImportBackupResult> {
        let doc: BackupDocument = serde_json::from_str(raw_json)
            .map_err(|e| CoreError::InvalidInput(format!("Invalid backup JSON: {e}")))?;
        let replace = mode == "replace";

        let mut counts = BackupCounts {
            spaces: 0,
            tabs: 0,
            bookmarks: 0,
            history: 0,
            notes: 0,
            has_settings: false,
            has_privacy: false,
        };

        if let Some(settings) = doc.settings {
            self.write_settings(&settings, true)?;
            counts.has_settings = true;
        }
        if let Some(privacy) = doc.privacy {
            let current = self.get_privacy_state()?;
            self.write_privacy_state(&privacy, &current.stats)?;
            counts.has_privacy = true;
        }

        if replace {
            let conn = self.lock()?;
            if doc.tabs.is_some() {
                conn.execute("DELETE FROM tabs", [])?;
            }
            if doc.spaces.is_some() {
                conn.execute("DELETE FROM spaces", [])?;
            }
            if doc.bookmarks.is_some() {
                conn.execute("DELETE FROM bookmarks", [])?;
            }
            if doc.history.is_some() {
                conn.execute("DELETE FROM history", [])?;
            }
            if doc.notes.is_some() {
                conn.execute("DELETE FROM notes", [])?;
            }
        }

        if let Some(spaces) = doc.spaces {
            let conn = self.lock()?;
            for s in spaces {
                conn.execute(
                    "INSERT OR REPLACE INTO spaces (id, user_id, name, color, icon, sort_order, is_active, isolated, created_at, updated_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
                    params![
                        s.id,
                        s.user_id,
                        s.name,
                        s.color,
                        s.icon,
                        s.order,
                        bool_to_int(s.is_active),
                        opt_bool_to_int(s.isolated),
                        s.created_at,
                        s.updated_at,
                    ],
                )?;
                counts.spaces += 1;
            }
        }

        if let Some(tabs) = doc.tabs {
            let conn = self.lock()?;
            for t in tabs {
                let res = conn.execute(
                    "INSERT OR REPLACE INTO tabs (id, space_id, url, title, favicon, is_pinned, sort_order, last_visited, created_at, is_audible, is_muted, is_sleeping, is_private, group_id)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)",
                    params![
                        t.id,
                        t.space_id,
                        t.url,
                        t.title,
                        t.favicon,
                        bool_to_int(t.is_pinned),
                        t.order,
                        t.last_visited,
                        t.created_at,
                        opt_bool_to_int(t.is_audible),
                        opt_bool_to_int(t.is_muted),
                        opt_bool_to_int(t.is_sleeping),
                        opt_bool_to_int(t.is_private),
                        t.group_id,
                    ],
                );
                if res.is_ok() {
                    counts.tabs += 1;
                }
            }
        }

        if let Some(bookmarks) = doc.bookmarks {
            let conn = self.lock()?;
            for b in bookmarks {
                conn.execute(
                    "INSERT OR REPLACE INTO bookmarks (id, url, title, favicon, space_id, folder, is_reading_list, is_read, sort_order, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
                    params![
                        b.id,
                        b.url,
                        b.title,
                        b.favicon,
                        b.space_id,
                        b.folder,
                        opt_bool_to_int(b.is_reading_list),
                        opt_bool_to_int(b.is_read),
                        b.order,
                        b.created_at,
                    ],
                )?;
                counts.bookmarks += 1;
            }
        }

        if let Some(history) = doc.history {
            let conn = self.lock()?;
            for h in history {
                conn.execute(
                    "INSERT OR REPLACE INTO history (id, url, title, favicon, visited_at, visit_count, space_id)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                    params![
                        h.id,
                        h.url,
                        h.title,
                        h.favicon,
                        h.visited_at,
                        h.visit_count,
                        h.space_id,
                    ],
                )?;
                counts.history += 1;
            }
        }

        if let Some(notes) = doc.notes {
            let conn = self.lock()?;
            for n in notes {
                conn.execute(
                    "INSERT OR REPLACE INTO notes (space_id, content, updated_at)
                     VALUES (?1, ?2, ?3)",
                    params![n.space_id, n.content, n.updated_at],
                )?;
                counts.notes += 1;
            }
        }

        Ok(ImportBackupResult {
            success: true,
            mode: if replace { "replace" } else { "merge" }.to_string(),
            counts,
        })
    }
}
