use super::{bool_to_int, now_iso, CoreError, CoreResult, Database};
use crate::models::{CreateTabGroupData, TabGroup, UpdateTabGroupData};
use rusqlite::{params, OptionalExtension};
use uuid::Uuid;

impl Database {
    pub fn list_tab_groups(&self, space_id: &str) -> CoreResult<Vec<TabGroup>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, space_id, parent_id, name, color, collapsed, sort_order, open_links_in_group, created_at
             FROM tab_groups
             WHERE space_id = ?1
             ORDER BY sort_order ASC, created_at ASC",
        )?;
        let rows = stmt
            .query_map(params![space_id], |row| {
                Ok(TabGroup {
                    id: row.get(0)?,
                    space_id: row.get(1)?,
                    parent_id: row.get(2)?,
                    name: row.get(3)?,
                    color: row.get(4)?,
                    collapsed: row.get::<_, i64>(5)? != 0,
                    order: row.get(6)?,
                    open_links_in_group: row.get::<_, i64>(7)? != 0,
                    created_at: row.get(8)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn create_tab_group(&self, data: CreateTabGroupData) -> CoreResult<TabGroup> {
        let id = Uuid::new_v4().to_string();
        let created_at = now_iso();
        let conn = self.lock()?;
        let next_order: i64 = conn.query_row(
            "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM tab_groups WHERE space_id = ?1",
            params![data.space_id],
            |row| row.get(0),
        )?;
        let group = TabGroup {
            id,
            space_id: data.space_id,
            parent_id: data.parent_id,
            name: data.name,
            color: data.color,
            collapsed: false,
            order: next_order,
            open_links_in_group: false,
            created_at,
        };
        conn.execute(
            "INSERT INTO tab_groups (id, space_id, parent_id, name, color, collapsed, sort_order, open_links_in_group, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                group.id,
                group.space_id,
                group.parent_id,
                group.name,
                group.color,
                bool_to_int(group.collapsed),
                group.order,
                bool_to_int(group.open_links_in_group),
                group.created_at,
            ],
        )?;
        Ok(group)
    }

    pub fn update_tab_group(&self, id: &str, data: UpdateTabGroupData) -> CoreResult<TabGroup> {
        let conn = self.lock()?;
        let mut group = conn
            .query_row(
                "SELECT id, space_id, parent_id, name, color, collapsed, sort_order, open_links_in_group, created_at
                 FROM tab_groups WHERE id = ?1",
                params![id],
                |row| {
                    Ok(TabGroup {
                        id: row.get(0)?,
                        space_id: row.get(1)?,
                        parent_id: row.get(2)?,
                        name: row.get(3)?,
                        color: row.get(4)?,
                        collapsed: row.get::<_, i64>(5)? != 0,
                        order: row.get(6)?,
                        open_links_in_group: row.get::<_, i64>(7)? != 0,
                        created_at: row.get(8)?,
                    })
                },
            )
            .optional()?
            .ok_or_else(|| CoreError::NotFound(format!("TabGroup {id}")))?;

        if let Some(name) = data.name {
            group.name = name;
        }
        if let Some(color) = data.color {
            group.color = color;
        }
        if let Some(collapsed) = data.collapsed {
            group.collapsed = collapsed;
        }
        if let Some(parent_id) = data.parent_id {
            group.parent_id = parent_id;
        }
        if let Some(order) = data.order {
            group.order = order;
        }
        if let Some(open_links) = data.open_links_in_group {
            group.open_links_in_group = open_links;
        }

        conn.execute(
            "UPDATE tab_groups
             SET name = ?1, color = ?2, collapsed = ?3, parent_id = ?4, sort_order = ?5, open_links_in_group = ?6
             WHERE id = ?7",
            params![
                group.name,
                group.color,
                bool_to_int(group.collapsed),
                group.parent_id,
                group.order,
                bool_to_int(group.open_links_in_group),
                group.id,
            ],
        )?;
        Ok(group)
    }

    pub fn remove_tab_group(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        conn.execute("UPDATE tabs SET group_id = NULL WHERE group_id = ?1", params![id])?;
        let deleted = conn.execute("DELETE FROM tab_groups WHERE id = ?1", params![id])?;
        Ok(deleted > 0)
    }
}
