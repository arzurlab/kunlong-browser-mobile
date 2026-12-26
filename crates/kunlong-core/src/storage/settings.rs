use super::{
    bool_to_int, int_to_opt_bool, now_iso, opt_bool_to_int, CoreResult, Database, DEFAULT_USER_ID,
};
use crate::models::{Settings, UpdateSettingsData};
use rusqlite::{params, OptionalExtension};
use std::collections::HashMap;

const DEFAULT_SETTINGS_ID: &str = "default-settings";

pub fn default_settings() -> Settings {
    Settings {
        id: DEFAULT_SETTINGS_ID.to_string(),
        user_id: DEFAULT_USER_ID.to_string(),
        default_search_engine: "duckduckgo".to_string(),
        theme: "dark".to_string(),
        sidebar_collapsed: false,
        blur_links: Some(false),
        accent_color: None,
        accent_preset: Some("kunlong-blue".to_string()),
        web_color_scheme: Some("match-browser".to_string()),
        smooth_scrolling: Some(true),
        theme_animations: Some(true),
        start_page_scene_animations: Some(true),
        browser_font: Some("system".to_string()),
        startup_behavior: Some("previous-session".to_string()),
        startup_custom_urls: Some(Vec::new()),
        new_tab_page: Some("start-page".to_string()),
        default_zoom: Some(100),
        auto_archive_duration: Some("off".to_string()),
        memory_saver_enabled: Some(true),
        sleep_timeout_minutes: Some(30),
        new_tabs_on_top: Some(false),
        auto_mini_player: Some(false),
        favorites_bar: Some("new-tab".to_string()),
        spellcheck: Some(true),
        safe_browsing: Some(true),
        auto_update: Some(true),
        search_suggestions: Some(true),
        ask_where_to_save: Some(false),
        language: Some("system".to_string()),
        translate_to: Some(String::new()),
        app_icon: Some("bright-vibe".to_string()),
        shortcuts: Some(HashMap::new()),
        spellcheck_languages: Some(Vec::new()),
        download_path: None,
        open_folder_on_download: Some(false),
        tab_layout: Some("sidebar".to_string()),
        ai_model: None,
        updated_at: now_iso(),
    }
}

fn parse_urls(raw: Option<String>) -> Option<Vec<String>> {
    raw.and_then(|s| serde_json::from_str::<Vec<String>>(&s).ok())
}

fn encode_urls(urls: &Option<Vec<String>>) -> Option<String> {
    urls.as_ref().and_then(|v| serde_json::to_string(v).ok())
}

fn parse_shortcuts(raw: Option<String>) -> Option<HashMap<String, Vec<String>>> {
    raw.and_then(|s| serde_json::from_str::<HashMap<String, Vec<String>>>(&s).ok())
}

fn encode_shortcuts(shortcuts: &Option<HashMap<String, Vec<String>>>) -> Option<String> {
    shortcuts.as_ref().and_then(|v| serde_json::to_string(v).ok())
}

impl Database {
    pub fn get_settings(&self) -> CoreResult<Settings> {
        let conn = self.lock()?;
        let existing: Option<Settings> = conn
            .query_row(
                "SELECT id, user_id, default_search_engine, theme, sidebar_collapsed,
                        blur_links, accent_color, accent_preset, web_color_scheme,
                        smooth_scrolling, theme_animations, start_page_scene_animations,
                        browser_font, startup_behavior, startup_custom_urls, new_tab_page,
                        default_zoom, auto_archive_duration, memory_saver_enabled,
                        sleep_timeout_minutes, new_tabs_on_top, auto_mini_player,
                        favorites_bar, spellcheck, safe_browsing, auto_update,
                        search_suggestions, ask_where_to_save, language, translate_to,
                        app_icon, shortcuts, spellcheck_languages, download_path,
                        open_folder_on_download, tab_layout, ai_model, updated_at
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
                        accent_color: row.get(6)?,
                        accent_preset: row.get(7)?,
                        web_color_scheme: row.get(8)?,
                        smooth_scrolling: int_to_opt_bool(row.get(9)?),
                        theme_animations: int_to_opt_bool(row.get(10)?),
                        start_page_scene_animations: int_to_opt_bool(row.get(11)?),
                        browser_font: row.get(12)?,
                        startup_behavior: row.get(13)?,
                        startup_custom_urls: parse_urls(row.get(14)?),
                        new_tab_page: row.get(15)?,
                        default_zoom: row.get(16)?,
                        auto_archive_duration: row.get(17)?,
                        memory_saver_enabled: int_to_opt_bool(row.get(18)?),
                        sleep_timeout_minutes: row.get(19)?,
                        new_tabs_on_top: int_to_opt_bool(row.get(20)?),
                        auto_mini_player: int_to_opt_bool(row.get(21)?),
                        favorites_bar: row.get(22)?,
                        spellcheck: int_to_opt_bool(row.get(23)?),
                        safe_browsing: int_to_opt_bool(row.get(24)?),
                        auto_update: int_to_opt_bool(row.get(25)?),
                        search_suggestions: int_to_opt_bool(row.get(26)?),
                        ask_where_to_save: int_to_opt_bool(row.get(27)?),
                        language: row.get(28)?,
                        translate_to: row.get(29)?,
                        app_icon: row.get(30)?,
                        shortcuts: parse_shortcuts(row.get(31)?),
                        spellcheck_languages: parse_urls(row.get(32)?),
                        download_path: row.get(33)?,
                        open_folder_on_download: int_to_opt_bool(row.get(34)?),
                        tab_layout: row.get(35)?,
                        ai_model: row.get(36)?,
                        updated_at: row.get(37)?,
                    })
                },
            )
            .optional()?;

        if let Some(settings) = existing {
            return Ok(settings);
        }

        let settings = default_settings();
        drop(conn);
        self.write_settings(&settings, true)?;
        Ok(settings)
    }

    pub fn update_settings(&self, data: UpdateSettingsData) -> CoreResult<Settings> {
        let mut settings = self.get_settings()?;
        if let Some(v) = data.default_search_engine {
            settings.default_search_engine = v;
        }
        if let Some(v) = data.theme {
            settings.theme = v;
        }
        if let Some(v) = data.sidebar_collapsed {
            settings.sidebar_collapsed = v;
        }
        if let Some(v) = data.blur_links {
            settings.blur_links = Some(v);
        }
        if let Some(v) = data.accent_color {
            settings.accent_color = Some(v);
        }
        if let Some(v) = data.accent_preset {
            settings.accent_preset = Some(v);
        }
        if let Some(v) = data.web_color_scheme {
            settings.web_color_scheme = Some(v);
        }
        if let Some(v) = data.smooth_scrolling {
            settings.smooth_scrolling = Some(v);
        }
        if let Some(v) = data.theme_animations {
            settings.theme_animations = Some(v);
        }
        if let Some(v) = data.start_page_scene_animations {
            settings.start_page_scene_animations = Some(v);
        }
        if let Some(v) = data.browser_font {
            settings.browser_font = Some(v);
        }
        if let Some(v) = data.startup_behavior {
            settings.startup_behavior = Some(v);
        }
        if let Some(v) = data.startup_custom_urls {
            settings.startup_custom_urls = Some(v);
        }
        if let Some(v) = data.new_tab_page {
            settings.new_tab_page = Some(v);
        }
        if let Some(v) = data.default_zoom {
            settings.default_zoom = Some(v.clamp(50, 200));
        }
        if let Some(v) = data.auto_archive_duration {
            settings.auto_archive_duration = Some(v);
        }
        if let Some(v) = data.memory_saver_enabled {
            settings.memory_saver_enabled = Some(v);
        }
        if let Some(v) = data.sleep_timeout_minutes {
            settings.sleep_timeout_minutes = Some(v.clamp(5, 240));
        }
        if let Some(v) = data.new_tabs_on_top {
            settings.new_tabs_on_top = Some(v);
        }
        if let Some(v) = data.auto_mini_player {
            settings.auto_mini_player = Some(v);
        }
        if let Some(v) = data.favorites_bar {
            settings.favorites_bar = Some(v);
        }
        if let Some(v) = data.spellcheck {
            settings.spellcheck = Some(v);
        }
        if let Some(v) = data.safe_browsing {
            settings.safe_browsing = Some(v);
        }
        if let Some(v) = data.auto_update {
            settings.auto_update = Some(v);
        }
        if let Some(v) = data.search_suggestions {
            settings.search_suggestions = Some(v);
        }
        if let Some(v) = data.ask_where_to_save {
            settings.ask_where_to_save = Some(v);
        }
        if let Some(v) = data.language {
            settings.language = Some(v);
        }
        if let Some(v) = data.translate_to {
            settings.translate_to = Some(v);
        }
        if let Some(v) = data.app_icon {
            settings.app_icon = Some(v);
        }
        if let Some(v) = data.shortcuts {
            settings.shortcuts = Some(v);
        }
        if let Some(v) = data.spellcheck_languages {
            settings.spellcheck_languages = Some(v);
        }
        if let Some(v) = data.download_path {
            settings.download_path = Some(v);
        }
        if let Some(v) = data.open_folder_on_download {
            settings.open_folder_on_download = Some(v);
        }
        if let Some(v) = data.tab_layout {
            settings.tab_layout = Some(v);
        }
        if let Some(v) = data.ai_model {
            settings.ai_model = Some(v);
        }
        settings.updated_at = now_iso();
        self.write_settings(&settings, false)?;
        Ok(settings)
    }

    pub fn reset_settings(&self) -> CoreResult<Settings> {
        let settings = default_settings();
        self.write_settings(&settings, true)?;
        Ok(settings)
    }

    pub(crate) fn write_settings(&self, s: &Settings, replace: bool) -> CoreResult<()> {
        let conn = self.lock()?;
        let sql = if replace {
            "INSERT OR REPLACE INTO settings (
                id, user_id, default_search_engine, theme, sidebar_collapsed,
                blur_links, accent_color, accent_preset, web_color_scheme,
                smooth_scrolling, theme_animations, start_page_scene_animations,
                browser_font, startup_behavior, startup_custom_urls, new_tab_page,
                default_zoom, auto_archive_duration, memory_saver_enabled,
                sleep_timeout_minutes, new_tabs_on_top, auto_mini_player,
                favorites_bar, spellcheck, safe_browsing, auto_update,
                search_suggestions, ask_where_to_save, language, translate_to,
                app_icon, shortcuts, spellcheck_languages, download_path,
                open_folder_on_download, tab_layout, ai_model, updated_at
             ) VALUES (
                ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16,
                ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?25, ?26, ?27, ?28, ?29, ?30,
                ?31, ?32, ?33, ?34, ?35, ?36, ?37, ?38
             )"
        } else {
            "UPDATE settings SET
                user_id = ?2, default_search_engine = ?3, theme = ?4, sidebar_collapsed = ?5,
                blur_links = ?6, accent_color = ?7, accent_preset = ?8, web_color_scheme = ?9,
                smooth_scrolling = ?10, theme_animations = ?11, start_page_scene_animations = ?12,
                browser_font = ?13, startup_behavior = ?14, startup_custom_urls = ?15, new_tab_page = ?16,
                default_zoom = ?17, auto_archive_duration = ?18, memory_saver_enabled = ?19,
                sleep_timeout_minutes = ?20, new_tabs_on_top = ?21, auto_mini_player = ?22,
                favorites_bar = ?23, spellcheck = ?24, safe_browsing = ?25, auto_update = ?26,
                search_suggestions = ?27, ask_where_to_save = ?28, language = ?29, translate_to = ?30,
                app_icon = ?31, shortcuts = ?32, spellcheck_languages = ?33, download_path = ?34,
                open_folder_on_download = ?35, tab_layout = ?36, ai_model = ?37, updated_at = ?38
             WHERE id = ?1"
        };
        conn.execute(
            sql,
            params![
                s.id,
                s.user_id,
                s.default_search_engine,
                s.theme,
                bool_to_int(s.sidebar_collapsed),
                opt_bool_to_int(s.blur_links),
                s.accent_color,
                s.accent_preset,
                s.web_color_scheme,
                opt_bool_to_int(s.smooth_scrolling),
                opt_bool_to_int(s.theme_animations),
                opt_bool_to_int(s.start_page_scene_animations),
                s.browser_font,
                s.startup_behavior,
                encode_urls(&s.startup_custom_urls),
                s.new_tab_page,
                s.default_zoom,
                s.auto_archive_duration,
                opt_bool_to_int(s.memory_saver_enabled),
                s.sleep_timeout_minutes,
                opt_bool_to_int(s.new_tabs_on_top),
                opt_bool_to_int(s.auto_mini_player),
                s.favorites_bar,
                opt_bool_to_int(s.spellcheck),
                opt_bool_to_int(s.safe_browsing),
                opt_bool_to_int(s.auto_update),
                opt_bool_to_int(s.search_suggestions),
                opt_bool_to_int(s.ask_where_to_save),
                s.language,
                s.translate_to,
                s.app_icon,
                encode_shortcuts(&s.shortcuts),
                encode_urls(&s.spellcheck_languages),
                s.download_path,
                opt_bool_to_int(s.open_folder_on_download),
                s.tab_layout,
                s.ai_model,
                s.updated_at,
            ],
        )?;
        Ok(())
    }
}
