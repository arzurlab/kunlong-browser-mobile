use super::{bool_to_int, int_to_opt_bool, now_iso, opt_bool_to_int, CoreError, CoreResult, Database};
use crate::models::{CreateTabData, Tab, UpdateTabData};
use rusqlite::{params, OptionalExtension, Row};
use uuid::Uuid;

fn row_to_tab(row: &Row<'_>) -> rusqlite::Result<Tab> {
    Ok(Tab {
        id: row.get(0)?,
        space_id: row.get(1)?,
        url: row.get(2)?,
        title: row.get(3)?,
        favicon: row.get(4)?,
        is_pinned: row.get::<_, i64>(5)? != 0,
        order: row.get(6)?,
        last_visited: row.get(7)?,
        created_at: row.get(8)?,
        is_audible: int_to_opt_bool(row.get(9)?),
        is_muted: int_to_opt_bool(row.get(10)?),
        is_sleeping: int_to_opt_bool(row.get(11)?),
        is_private: int_to_opt_bool(row.get(12)?),
        group_id: row.get(13)?,
    })
}

impl Database {
    pub fn list_tabs(&self, space_id: &str) -> CoreResult<Vec<Tab>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, space_id, url, title, favicon, is_pinned, sort_order, last_visited, created_at,
                    is_audible, is_muted, is_sleeping, is_private, group_id
             FROM tabs
             WHERE space_id = ?1
             ORDER BY is_pinned DESC, sort_order ASC, created_at ASC",
        )?;
        let rows = stmt.query_map(params![space_id], row_to_tab)?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn create_tab(&self, data: CreateTabData) -> CoreResult<Tab> {
        let conn = self.lock()?;
        let next_order = match data.order {
            Some(o) => o,
            None => conn.query_row(
                "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM tabs WHERE space_id = ?1",
                params![data.space_id],
                |r| r.get(0),
            )?,
        };
        let now = now_iso();
        let url = data.url.trim().to_string();
        let title = data
            .title
            .map(|t| t.trim().to_string())
            .filter(|t| !t.is_empty())
            .unwrap_or_else(|| {
                if url.is_empty() {
                    "New Tab".to_string()
                } else {
                    url.clone()
                }
            });

        let tab = Tab {
            id: Uuid::new_v4().to_string(),
            space_id: data.space_id,
            url,
            title,
            favicon: data.favicon,
            is_pinned: data.is_pinned.unwrap_or(false),
            order: next_order,
            last_visited: now.clone(),
            created_at: now,
            is_audible: None,
            is_muted: None,
            is_sleeping: None,
            is_private: data.is_private,
            group_id: data.group_id,
        };

        conn.execute(
            "INSERT INTO tabs (id, space_id, url, title, favicon, is_pinned, sort_order, last_visited, created_at,
                               is_audible, is_muted, is_sleeping, is_private, group_id)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)",
            params![
                tab.id,
                tab.space_id,
                tab.url,
                tab.title,
                tab.favicon,
                bool_to_int(tab.is_pinned),
                tab.order,
                tab.last_visited,
                tab.created_at,
                opt_bool_to_int(tab.is_audible),
                opt_bool_to_int(tab.is_muted),
                opt_bool_to_int(tab.is_sleeping),
                opt_bool_to_int(tab.is_private),
                tab.group_id,
            ],
        )?;
        Ok(tab)
    }

    pub fn update_tab(&self, id: &str, data: UpdateTabData) -> CoreResult<Tab> {
        let conn = self.lock()?;
        let mut tab: Tab = conn
            .query_row(
                "SELECT id, space_id, url, title, favicon, is_pinned, sort_order, last_visited, created_at,
                        is_audible, is_muted, is_sleeping, is_private, group_id
                 FROM tabs WHERE id = ?1",
                params![id],
                row_to_tab,
            )
            .optional()?
            .ok_or_else(|| CoreError::NotFound(format!("Tab {id} not found")))?;

        if let Some(url) = data.url {
            tab.url = url;
            tab.last_visited = now_iso();
        }
        if let Some(title) = data.title {
            tab.title = title;
        }
        if let Some(favicon) = data.favicon {
            tab.favicon = favicon;
        }
        if let Some(is_pinned) = data.is_pinned {
            tab.is_pinned = is_pinned;
        }
        if let Some(order) = data.order {
            tab.order = order;
        }
        if let Some(space_id) = data.space_id {
            tab.space_id = space_id;
        }
        if let Some(group_id) = data.group_id {
            tab.group_id = group_id;
        }

        conn.execute(
            "UPDATE tabs
             SET space_id = ?1, url = ?2, title = ?3, favicon = ?4, is_pinned = ?5,
                 sort_order = ?6, last_visited = ?7, group_id = ?8
             WHERE id = ?9",
            params![
                tab.space_id,
                tab.url,
                tab.title,
                tab.favicon,
                bool_to_int(tab.is_pinned),
                tab.order,
                tab.last_visited,
                tab.group_id,
                tab.id,
            ],
        )?;
        Ok(tab)
    }

    pub fn remove_tab(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let changed = conn.execute("DELETE FROM tabs WHERE id = ?1", params![id])?;
        Ok(changed > 0)
    }

    pub fn reorder_tabs(&self, space_id: &str, ordered_ids: &[String]) -> CoreResult<Vec<Tab>> {
        {
            let mut conn = self.lock()?;
            let tx = conn.transaction()?;
            for (idx, id) in ordered_ids.iter().enumerate() {
                tx.execute(
                    "UPDATE tabs SET sort_order = ?1 WHERE id = ?2 AND space_id = ?3",
                    params![idx as i64, id, space_id],
                )?;
            }
            tx.commit()?;
        }
        self.list_tabs(space_id)
    }
}
