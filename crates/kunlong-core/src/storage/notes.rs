use super::{now_iso, CoreResult, Database};
use rusqlite::{params, OptionalExtension};

impl Database {
    pub fn get_note(&self, space_id: &str) -> CoreResult<String> {
        let conn = self.lock()?;
        let content: Option<String> = conn
            .query_row(
                "SELECT content FROM notes WHERE space_id = ?1",
                params![space_id],
                |r| r.get(0),
            )
            .optional()?;
        Ok(content.unwrap_or_default())
    }

    pub fn save_note(&self, space_id: &str, content: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        conn.execute(
            "INSERT INTO notes (space_id, content, updated_at)
             VALUES (?1, ?2, ?3)
             ON CONFLICT(space_id) DO UPDATE SET content = excluded.content, updated_at = excluded.updated_at",
            params![space_id, content, now_iso()],
        )?;
        Ok(true)
    }
}
