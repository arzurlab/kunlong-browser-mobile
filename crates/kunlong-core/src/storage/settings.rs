use super::{bool_to_int, int_to_opt_bool, now_iso, opt_bool_to_int, CoreResult, Database, DEFAULT_USER_ID};
use crate::models::{Settings, UpdateSettingsData};
use rusqlite::{params, OptionalExtension};

const DEFAULT_SETTINGS_ID: &str = "default-settings";

impl Database {
    pub fn get_settings(&self) -> CoreResult<Settings> {
        let conn = self.lock()?;
        let existing: Option<Settings> = conn
            .query_row(
                "SELECT id, user_id, default_search_engine, theme, sidebar_collapsed,
                        blur_links, accent_preset, web_color_scheme, safe_browsing, language, app_icon, updated_at
                 FROM settings WHERE id = ?1",
                params![DEFAULT_SETTINGS_ID],
                |row| {
                    Ok(Settings {
                        id: row.get(0)?,
                        user_id: row.get(1)?,
                        default_search_engine: row.get(2)?,
                        theme: row.get(3)?,
                        sidebar_collapsed: row.get::<_, i64>(4)? != 0,
                        blur_links: int_to_opt_bool(row.get(5)?),
                        accent_preset: row.get(6)?,
                        web_color_scheme: row.get(7)?,
                        safe_browsing: int_to_opt_bool(row.get(8)?),
                        language: row.get(9)?,
                        app_icon: row.get(10)?,
                        updated_at: row.get(11)?,
                    })
                },
            )
            .optional()?;

        if let Some(settings) = existing {
            return Ok(settings);
        }

        let settings = Settings {
            id: DEFAULT_SETTINGS_ID.to_string(),
            user_id: DEFAULT_USER_ID.to_string(),
            default_search_engine: "duckduckgo".to_string(),
            theme: "system".to_string(),
            sidebar_collapsed: false,
            blur_links: Some(false),
            accent_preset: Some("kunlong-blue".to_string()),
            web_color_scheme: Some("match-browser".to_string()),
            safe_browsing: Some(true),
            language: Some("system".to_string()),
            app_icon: Some("bright-vibe".to_string()),
            updated_at: now_iso(),
        };

        conn.execute(
            "INSERT INTO settings (id, user_id, default_search_engine, theme, sidebar_collapsed,
                                   blur_links, accent_preset, web_color_scheme, safe_browsing, language, app_icon, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
            params![
                settings.id,
                settings.user_id,
                settings.default_search_engine,
                settings.theme,
                bool_to_int(settings.sidebar_collapsed),
                opt_bool_to_int(settings.blur_links),
                settings.accent_preset,
                settings.web_color_scheme,
                opt_bool_to_int(settings.safe_browsing),
                settings.language,
                settings.app_icon,
                settings.updated_at,
            ],
        )?;
        Ok(settings)
    }

    pub fn update_settings(&self, data: UpdateSettingsData) -> CoreResult<Settings> {
        let mut settings = self.get_settings()?;
        if let Some(engine) = data.default_search_engine {
            settings.default_search_engine = engine;
        }
        if let Some(theme) = data.theme {
            settings.theme = theme;
        }
        if let Some(collapsed) = data.sidebar_collapsed {
            settings.sidebar_collapsed = collapsed;
        }
        if let Some(blur_links) = data.blur_links {
            settings.blur_links = Some(blur_links);
        }
        if let Some(accent) = data.accent_preset {
            settings.accent_preset = Some(accent);
        }
        if let Some(scheme) = data.web_color_scheme {
            settings.web_color_scheme = Some(scheme);
        }
        if let Some(safe_browsing) = data.safe_browsing {
            settings.safe_browsing = Some(safe_browsing);
        }
        if let Some(language) = data.language {
            settings.language = Some(language);
        }
        if let Some(app_icon) = data.app_icon {
            settings.app_icon = Some(app_icon);
        }
        settings.updated_at = now_iso();

        let conn = self.lock()?;
        conn.execute(
            "UPDATE settings
             SET default_search_engine = ?1, theme = ?2, sidebar_collapsed = ?3, blur_links = ?4,
                 accent_preset = ?5, web_color_scheme = ?6, safe_browsing = ?7, language = ?8, app_icon = ?9, updated_at = ?10
             WHERE id = ?11",
            params![
                settings.default_search_engine,
                settings.theme,
                bool_to_int(settings.sidebar_collapsed),
                opt_bool_to_int(settings.blur_links),
                settings.accent_preset,
                settings.web_color_scheme,
                opt_bool_to_int(settings.safe_browsing),
                settings.language,
                settings.app_icon,
                settings.updated_at,
                settings.id,
            ],
        )?;
        Ok(settings)
    }
}
