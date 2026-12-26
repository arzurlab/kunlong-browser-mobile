use super::{now_iso, CoreError, CoreResult, Database};
use crate::models::{AddDownloadData, DownloadRecord};
use rusqlite::params;
use uuid::Uuid;

impl Database {
    pub fn list_downloads(&self) -> CoreResult<Vec<DownloadRecord>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, filename, save_path, total_bytes, received_bytes, state, start_time, end_time, url
             FROM downloads
             ORDER BY start_time DESC",
        )?;
        let rows = stmt
            .query_map([], |row| {
                Ok(DownloadRecord {
                    id: row.get(0)?,
                    filename: row.get(1)?,
                    save_path: row.get(2)?,
                    total_bytes: row.get(3)?,
                    received_bytes: row.get(4)?,
                    state: row.get(5)?,
                    start_time: row.get(6)?,
                    end_time: row.get(7)?,
                    url: row.get(8)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn add_download(&self, data: AddDownloadData) -> CoreResult<DownloadRecord> {
        let filename = data.filename.trim().to_string();
        if filename.is_empty() {
            return Err(CoreError::InvalidInput(
                "Download filename cannot be empty".into(),
            ));
        }
        let record = DownloadRecord {
            id: Uuid::new_v4().to_string(),
            filename,
            save_path: data.save_path,
            total_bytes: data.total_bytes.unwrap_or(0).max(0),
            received_bytes: data.received_bytes.unwrap_or(0).max(0),
            state: data.state.unwrap_or_else(|| "completed".to_string()),
            start_time: data.start_time.unwrap_or_else(now_iso),
            end_time: data.end_time,
            url: data.url,
        };
        let conn = self.lock()?;
        conn.execute(
            "INSERT INTO downloads (id, filename, save_path, total_bytes, received_bytes, state, start_time, end_time, url)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                record.id,
                record.filename,
                record.save_path,
                record.total_bytes,
                record.received_bytes,
                record.state,
                record.start_time,
                record.end_time,
                record.url,
            ],
        )?;
        Ok(record)
    }

    pub fn remove_download(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let affected = conn.execute("DELETE FROM downloads WHERE id = ?1", params![id])?;
        Ok(affected > 0)
    }

    pub fn clear_downloads(&self) -> CoreResult<bool> {
        let conn = self.lock()?;
        conn.execute("DELETE FROM downloads", [])?;
        Ok(true)
    }
}
