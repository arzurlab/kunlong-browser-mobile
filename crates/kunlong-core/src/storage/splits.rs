use super::{now_iso, CoreError, CoreResult, Database};
use crate::models::{SaveSplitData, SavedSplit, SavedSplitPane};
use rusqlite::params;
use uuid::Uuid;

impl Database {
    pub fn list_saved_splits(&self) -> CoreResult<Vec<SavedSplit>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, primary_url, primary_title, secondary_url, secondary_title, ratio, created_at
             FROM saved_splits
             ORDER BY created_at DESC",
        )?;
        let rows = stmt
            .query_map([], |row| {
                Ok(SavedSplit {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    primary: SavedSplitPane {
                        url: row.get(2)?,
                        title: row.get(3)?,
                    },
                    secondary: SavedSplitPane {
                        url: row.get(4)?,
                        title: row.get(5)?,
                    },
                    ratio: row.get(6)?,
                    created_at: row.get(7)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn save_split(&self, data: SaveSplitData) -> CoreResult<SavedSplit> {
        let name = data.name.trim().to_string();
        if name.is_empty() {
            return Err(CoreError::InvalidInput("Split name cannot be empty".into()));
        }
        let ratio = if data.ratio.is_finite() {
            data.ratio.clamp(0.15, 0.85)
        } else {
            0.5
        };
        let split = SavedSplit {
            id: Uuid::new_v4().to_string(),
            name,
            primary: data.primary,
            secondary: data.secondary,
            ratio,
            created_at: now_iso(),
        };
        let conn = self.lock()?;
        conn.execute(
            "INSERT INTO saved_splits (id, name, primary_url, primary_title, secondary_url, secondary_title, ratio, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                split.id,
                split.name,
                split.primary.url,
                split.primary.title,
                split.secondary.url,
                split.secondary.title,
                split.ratio,
                split.created_at,
            ],
        )?;
        Ok(split)
    }

    pub fn remove_saved_split(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let affected = conn.execute("DELETE FROM saved_splits WHERE id = ?1", params![id])?;
        Ok(affected > 0)
    }
}
