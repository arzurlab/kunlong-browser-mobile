use super::{int_to_opt_bool, now_iso, opt_bool_to_int, bool_to_int, CoreError, CoreResult, Database, DEFAULT_USER_ID};
use crate::models::{CreateSpaceData, CreateTabData, Space, UpdateSpaceData};
use rusqlite::{params, OptionalExtension, Row};
use uuid::Uuid;

fn row_to_space(row: &Row<'_>) -> rusqlite::Result<Space> {
    Ok(Space {
        id: row.get(0)?,
        user_id: row.get(1)?,
        name: row.get(2)?,
        color: row.get(3)?,
        icon: row.get(4)?,
        order: row.get(5)?,
        is_active: row.get::<_, i64>(6)? != 0,
        isolated: int_to_opt_bool(row.get(7)?),
        created_at: row.get(8)?,
        updated_at: row.get(9)?,
    })
}

impl Database {
    pub fn list_spaces(&self) -> CoreResult<Vec<Space>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, user_id, name, color, icon, sort_order, is_active, isolated, created_at, updated_at
             FROM spaces
             ORDER BY sort_order ASC, created_at ASC",
        )?;
        let rows = stmt.query_map([], row_to_space)?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn create_space(&self, data: CreateSpaceData) -> CoreResult<Space> {
        let name = data.name.trim().to_string();
        if name.is_empty() {
            return Err(CoreError::InvalidInput("Space name cannot be empty".into()));
        }
        let now = now_iso();
        let initial_url = data.initial_url.clone();
        let initial_title = data.initial_title.clone();

        let space = {
            let conn = self.lock()?;
            let next_order = match data.order {
                Some(o) => o,
                None => conn.query_row(
                    "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM spaces",
                    [],
                    |r| r.get(0),
                )?,
            };
            let existing_count: i64 =
                conn.query_row("SELECT COUNT(*) FROM spaces", [], |r| r.get(0))?;
            let is_active = existing_count == 0;

            let space = Space {
                id: Uuid::new_v4().to_string(),
                user_id: DEFAULT_USER_ID.to_string(),
                name,
                color: data.color.unwrap_or_else(|| "#3b82f6".to_string()),
                icon: data.icon.unwrap_or_else(|| "globe".to_string()),
                order: next_order,
                is_active,
                isolated: data.isolated,
                created_at: now.clone(),
                updated_at: now,
            };

            conn.execute(
                "INSERT INTO spaces (id, user_id, name, color, icon, sort_order, is_active, isolated, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
                params![
                    space.id,
                    space.user_id,
                    space.name,
                    space.color,
                    space.icon,
                    space.order,
                    bool_to_int(space.is_active),
                    opt_bool_to_int(space.isolated),
                    space.created_at,
                    space.updated_at,
                ],
            )?;
            space
        };

        if let Some(url) = initial_url {
            if !url.trim().is_empty() {
                let _ = self.create_tab(CreateTabData {
                    space_id: space.id.clone(),
                    url,
                    title: initial_title,
                    ..Default::default()
                })?;
            }
        }

        Ok(space)
    }

    pub fn update_space(&self, id: &str, data: UpdateSpaceData) -> CoreResult<Space> {
        let conn = self.lock()?;
        let mut space: Space = conn
            .query_row(
                "SELECT id, user_id, name, color, icon, sort_order, is_active, isolated, created_at, updated_at
                 FROM spaces WHERE id = ?1",
                params![id],
                row_to_space,
            )
            .optional()?
            .ok_or_else(|| CoreError::NotFound(format!("Space {id} not found")))?;

        if let Some(name) = data.name {
            let trimmed = name.trim();
            if !trimmed.is_empty() {
                space.name = trimmed.to_string();
            }
        }
        if let Some(color) = data.color {
            space.color = color;
        }
        if let Some(icon) = data.icon {
            space.icon = icon;
        }
        if let Some(order) = data.order {
            space.order = order;
        }
        if let Some(isolated) = data.isolated {
            space.isolated = Some(isolated);
        }
        if let Some(is_active) = data.is_active {
            if is_active {
                conn.execute("UPDATE spaces SET is_active = 0", [])?;
            }
            space.is_active = is_active;
        }
        space.updated_at = now_iso();

        conn.execute(
            "UPDATE spaces
             SET name = ?1, color = ?2, icon = ?3, sort_order = ?4, is_active = ?5, isolated = ?6, updated_at = ?7
             WHERE id = ?8",
            params![
                space.name,
                space.color,
                space.icon,
                space.order,
                bool_to_int(space.is_active),
                opt_bool_to_int(space.isolated),
                space.updated_at,
                space.id,
            ],
        )?;
        Ok(space)
    }

    pub fn remove_space(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let changed = conn.execute("DELETE FROM spaces WHERE id = ?1", params![id])?;
        Ok(changed > 0)
    }

    pub fn set_active_space(&self, id: &str) -> CoreResult<Space> {
        self.update_space(
            id,
            UpdateSpaceData {
                is_active: Some(true),
                ..Default::default()
            },
        )
    }
}
