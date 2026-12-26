use super::{int_to_opt_bool, now_iso, opt_bool_to_int, CoreError, CoreResult, Database};
use crate::models::{AddBookmarkData, BookmarkItem, UpdateBookmarkData};
use rusqlite::{params, OptionalExtension, Row};
use uuid::Uuid;

fn row_to_bookmark(row: &Row<'_>) -> rusqlite::Result<BookmarkItem> {
    Ok(BookmarkItem {
        id: row.get(0)?,
        url: row.get(1)?,
        title: row.get(2)?,
        favicon: row.get(3)?,
        space_id: row.get(4)?,
        folder: row.get(5)?,
        is_reading_list: int_to_opt_bool(row.get(6)?),
        is_read: int_to_opt_bool(row.get(7)?),
        order: row.get(8)?,
        created_at: row.get(9)?,
    })
}

impl Database {
    pub fn list_bookmarks(&self) -> CoreResult<Vec<BookmarkItem>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, url, title, favicon, space_id, folder, is_reading_list, is_read, sort_order, created_at
             FROM bookmarks
             ORDER BY CASE WHEN sort_order IS NULL THEN 1 ELSE 0 END, sort_order ASC, created_at DESC",
        )?;
        let rows = stmt.query_map([], row_to_bookmark)?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn add_bookmark(&self, data: AddBookmarkData) -> CoreResult<BookmarkItem> {
        let url = data.url.trim().to_string();
        if url.is_empty() {
            return Err(CoreError::InvalidInput("Bookmark URL cannot be empty".into()));
        }
        let title = {
            let trimmed = data.title.trim();
            if trimmed.is_empty() {
                url.clone()
            } else {
                trimmed.to_string()
            }
        };
        let folder = data.folder.and_then(|f| {
            let t = f.trim().to_string();
            if t.is_empty() { None } else { Some(t) }
        });

        let conn = self.lock()?;
        let now = now_iso();
        if let Some(ref f) = folder {
            conn.execute(
                "INSERT OR IGNORE INTO bookmark_folders (name, created_at) VALUES (?1, ?2)",
                params![f, now],
            )?;
        }

        let next_order: Option<i64> = conn.query_row(
            "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM bookmarks",
            [],
            |r| r.get(0),
        )?;

        let item = BookmarkItem {
            id: Uuid::new_v4().to_string(),
            url,
            title,
            favicon: data.favicon,
            space_id: data.space_id,
            folder,
            is_reading_list: data.is_reading_list,
            is_read: data.is_reading_list.map(|_| false),
            order: next_order,
            created_at: now,
        };

        conn.execute(
            "INSERT INTO bookmarks (id, url, title, favicon, space_id, folder, is_reading_list, is_read, sort_order, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![
                item.id,
                item.url,
                item.title,
                item.favicon,
                item.space_id,
                item.folder,
                opt_bool_to_int(item.is_reading_list),
                opt_bool_to_int(item.is_read),
                item.order,
                item.created_at,
            ],
        )?;
        Ok(item)
    }

    pub fn delete_bookmark(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let changed = conn.execute("DELETE FROM bookmarks WHERE id = ?1", params![id])?;
        Ok(changed > 0)
    }

    pub fn delete_bookmark_by_url(&self, url: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let changed = conn.execute("DELETE FROM bookmarks WHERE url = ?1", params![url.trim()])?;
        Ok(changed > 0)
    }

    pub fn toggle_bookmark_read(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let current: Option<Option<i64>> = conn
            .query_row(
                "SELECT is_read FROM bookmarks WHERE id = ?1",
                params![id],
                |r| r.get(0),
            )
            .optional()?;
        let Some(current) = current else {
            return Ok(false);
        };
        let next = current.unwrap_or(0) == 0;
        conn.execute(
            "UPDATE bookmarks SET is_read = ?1 WHERE id = ?2",
            params![if next { 1 } else { 0 }, id],
        )?;
        Ok(next)
    }

    pub fn is_bookmarked(&self, url: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let exists: Option<i64> = conn
            .query_row(
                "SELECT 1 FROM bookmarks WHERE url = ?1 LIMIT 1",
                params![url.trim()],
                |r| r.get(0),
            )
            .optional()?;
        Ok(exists.is_some())
    }

    pub fn update_bookmark(
        &self,
        id: &str,
        data: UpdateBookmarkData,
    ) -> CoreResult<Option<BookmarkItem>> {
        let conn = self.lock()?;
        let existing: Option<BookmarkItem> = conn
            .query_row(
                "SELECT id, url, title, favicon, space_id, folder, is_reading_list, is_read, sort_order, created_at
                 FROM bookmarks WHERE id = ?1",
                params![id],
                row_to_bookmark,
            )
            .optional()?;

        let Some(mut item) = existing else {
            return Ok(None);
        };

        if let Some(title) = data.title {
            let trimmed = title.trim();
            if !trimmed.is_empty() {
                item.title = trimmed.to_string();
            }
        }
        if let Some(url) = data.url {
            let trimmed = url.trim();
            if !trimmed.is_empty() {
                item.url = trimmed.to_string();
            }
        }
        if let Some(folder) = data.folder {
            let trimmed = folder.trim();
            if trimmed.is_empty() {
                item.folder = None;
            } else {
                conn.execute(
                    "INSERT OR IGNORE INTO bookmark_folders (name, created_at) VALUES (?1, ?2)",
                    params![trimmed, now_iso()],
                )?;
                item.folder = Some(trimmed.to_string());
            }
        }

        conn.execute(
            "UPDATE bookmarks SET title = ?1, url = ?2, folder = ?3 WHERE id = ?4",
            params![item.title, item.url, item.folder, id],
        )?;
        Ok(Some(item))
    }

    pub fn reorder_bookmarks(&self, ids: &[String]) -> CoreResult<bool> {
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;
        for (idx, id) in ids.iter().enumerate() {
            tx.execute(
                "UPDATE bookmarks SET sort_order = ?1 WHERE id = ?2",
                params![idx as i64, id],
            )?;
        }
        tx.commit()?;
        Ok(true)
    }

    pub fn bookmark_folders(&self) -> CoreResult<Vec<String>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT DISTINCT name FROM (
                SELECT name FROM bookmark_folders
                UNION
                SELECT folder AS name FROM bookmarks WHERE folder IS NOT NULL AND folder != ''
             ) ORDER BY name COLLATE NOCASE ASC",
        )?;
        let rows = stmt.query_map([], |r| r.get::<_, String>(0))?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn create_bookmark_folder(&self, folder: &str) -> CoreResult<bool> {
        let name = folder.trim();
        if name.is_empty() {
            return Ok(false);
        }
        let conn = self.lock()?;
        let inserted = conn.execute(
            "INSERT OR IGNORE INTO bookmark_folders (name, created_at) VALUES (?1, ?2)",
            params![name, now_iso()],
        )?;
        Ok(inserted > 0)
    }

    pub fn rename_bookmark_folder(&self, from: &str, to: &str) -> CoreResult<i64> {
        let from = from.trim();
        let to = to.trim();
        if from.is_empty() || to.is_empty() || from == to {
            return Ok(0);
        }
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;
        tx.execute(
            "INSERT OR IGNORE INTO bookmark_folders (name, created_at) VALUES (?1, ?2)",
            params![to, now_iso()],
        )?;
        let updated = tx.execute(
            "UPDATE bookmarks SET folder = ?1 WHERE folder = ?2",
            params![to, from],
        )?;
        tx.execute(
            "DELETE FROM bookmark_folders WHERE name = ?1",
            params![from],
        )?;
        tx.commit()?;
        Ok(updated as i64)
    }

    pub fn delete_bookmark_folder(&self, folder: &str) -> CoreResult<i64> {
        let name = folder.trim();
        if name.is_empty() {
            return Ok(0);
        }
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;
        let cleared = tx.execute(
            "UPDATE bookmarks SET folder = NULL WHERE folder = ?1",
            params![name],
        )?;
        tx.execute(
            "DELETE FROM bookmark_folders WHERE name = ?1",
            params![name],
        )?;
        tx.commit()?;
        Ok(cleared as i64)
    }
}
