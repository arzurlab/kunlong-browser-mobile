use kunlong_core::{
    AddBookmarkData, AddDownloadData, CreateSpaceData, CreateTabData, CreateTabGroupData, Database,
    ExportBackupOptions, HistoryClearRange, HistoryFilterOptions, RecordVisitData, SaveSplitData,
    SavedSplitPane, UpdateBookmarkData, UpdatePrivacyShieldPrefs, UpdateSettingsData,
    UpdateSpaceData, UpdateTabData, UpdateTabGroupData,
};
use std::collections::HashMap;

#[test]
fn bookmarks_crud_and_folders() {
    let db = Database::open_in_memory().unwrap();

    assert!(db.list_bookmarks().unwrap().is_empty());
    assert!(!db.is_bookmarked("https://example.com").unwrap());

    let added = db
        .add_bookmark(AddBookmarkData {
            url: "https://example.com".into(),
            title: "Example".into(),
            folder: Some("Work".into()),
            is_reading_list: Some(true),
            ..Default::default()
        })
        .unwrap();

    assert!(db.is_bookmarked("https://example.com").unwrap());
    assert_eq!(db.bookmark_folders().unwrap(), vec!["Work".to_string()]);
    assert_eq!(added.is_read, Some(false));

    assert!(db.toggle_bookmark_read(&added.id).unwrap());

    let updated = db
        .update_bookmark(
            &added.id,
            UpdateBookmarkData {
                title: Some("Example Updated".into()),
                folder: Some("Docs".into()),
                ..Default::default()
            },
        )
        .unwrap()
        .unwrap();
    assert_eq!(updated.title, "Example Updated");
    assert_eq!(updated.folder.as_deref(), Some("Docs"));

    assert!(db.create_bookmark_folder("Empty").unwrap());
    let folders = db.bookmark_folders().unwrap();
    assert!(folders.contains(&"Docs".to_string()));
    assert!(folders.contains(&"Empty".to_string()));
    assert!(folders.contains(&"Work".to_string()));

    let renamed = db.rename_bookmark_folder("Docs", "Reference").unwrap();
    assert_eq!(renamed, 1);

    let cleared = db.delete_bookmark_folder("Reference").unwrap();
    assert_eq!(cleared, 1);

    let list = db.list_bookmarks().unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].folder, None);

    assert!(db.delete_bookmark(&added.id).unwrap());
    assert!(!db.is_bookmarked("https://example.com").unwrap());
}

#[test]
fn history_record_search_delete_and_clear() {
    let db = Database::open_in_memory().unwrap();

    let first = db
        .record_visit(RecordVisitData {
            url: "https://rust-lang.org".into(),
            title: Some("Rust".into()),
            space_id: Some("s1".into()),
            ..Default::default()
        })
        .unwrap()
        .unwrap();
    assert_eq!(first.visit_count, 1);

    let second = db
        .record_visit(RecordVisitData {
            url: "https://rust-lang.org".into(),
            title: Some("Rust Language".into()),
            space_id: Some("s1".into()),
            ..Default::default()
        })
        .unwrap()
        .unwrap();
    assert_eq!(second.id, first.id);
    assert_eq!(second.visit_count, 2);
    assert_eq!(second.title, "Rust Language");

    db.record_visit(RecordVisitData {
        url: "https://tauri.app".into(),
        title: Some("Tauri v2".into()),
        space_id: Some("s2".into()),
        ..Default::default()
    })
    .unwrap();

    let all = db.get_history(None).unwrap();
    assert_eq!(all.total, 2);

    let filtered = db
        .get_history(Some(HistoryFilterOptions {
            space_id: Some("s1".into()),
            ..Default::default()
        }))
        .unwrap();
    assert_eq!(filtered.total, 1);

    let found = db.search_history("tauri", Some(10)).unwrap();
    assert_eq!(found.len(), 1);
    assert_eq!(found[0].url, "https://tauri.app");

    assert!(db.delete_history_item(&found[0].id).unwrap());
    assert_eq!(db.get_history(None).unwrap().total, 1);

    db.clear_history(Some(HistoryClearRange::All)).unwrap();
    assert_eq!(db.get_history(None).unwrap().total, 0);
}

#[test]
fn spaces_tabs_notes_and_settings_crud() {
    let db = Database::open_in_memory().unwrap();

    let personal = db
        .create_space(CreateSpaceData {
            name: "Personal".into(),
            initial_url: Some("https://duckduckgo.com".into()),
            initial_title: Some("DuckDuckGo".into()),
            ..Default::default()
        })
        .unwrap();
    assert!(personal.is_active);

    let work = db
        .create_space(CreateSpaceData {
            name: "Work".into(),
            color: Some("#10b981".into()),
            ..Default::default()
        })
        .unwrap();
    assert!(!work.is_active);

    let active = db.set_active_space(&work.id).unwrap();
    assert!(active.is_active);
    let spaces = db.list_spaces().unwrap();
    assert_eq!(spaces.len(), 2);
    assert!(!spaces.iter().find(|s| s.id == personal.id).unwrap().is_active);

    let renamed = db
        .update_space(
            &work.id,
            UpdateSpaceData {
                name: Some("Engineering".into()),
                ..Default::default()
            },
        )
        .unwrap();
    assert_eq!(renamed.name, "Engineering");

    // Tabs
    let initial_tabs = db.list_tabs(&personal.id).unwrap();
    assert_eq!(initial_tabs.len(), 1);

    let t1 = db
        .create_tab(CreateTabData {
            space_id: work.id.clone(),
            url: "https://github.com".into(),
            title: Some("GitHub".into()),
            ..Default::default()
        })
        .unwrap();
    let t2 = db
        .create_tab(CreateTabData {
            space_id: work.id.clone(),
            url: "https://docs.rs".into(),
            title: Some("Docs.rs".into()),
            ..Default::default()
        })
        .unwrap();

    let updated_tab = db
        .update_tab(
            &t1.id,
            UpdateTabData {
                is_pinned: Some(true),
                title: Some("GitHub Pinned".into()),
                ..Default::default()
            },
        )
        .unwrap();
    assert!(updated_tab.is_pinned);
    assert_eq!(updated_tab.title, "GitHub Pinned");

    let reordered = db
        .reorder_tabs(&work.id, &[t2.id.clone(), t1.id.clone()])
        .unwrap();
    assert_eq!(reordered[0].id, t1.id); // pinned stays first

    assert!(db.remove_tab(&t2.id).unwrap());
    assert_eq!(db.list_tabs(&work.id).unwrap().len(), 1);

    // Cascade delete tabs when removing space
    assert!(db.remove_space(&work.id).unwrap());
    assert!(db.list_tabs(&work.id).unwrap().is_empty());

    // Notes
    assert_eq!(db.get_note(&personal.id).unwrap(), "");
    assert!(db.save_note(&personal.id, "Remember milk").unwrap());
    assert_eq!(db.get_note(&personal.id).unwrap(), "Remember milk");

    // Settings
    let settings = db.get_settings().unwrap();
    assert_eq!(settings.default_search_engine, "duckduckgo");
    let updated_settings = db
        .update_settings(UpdateSettingsData {
            default_search_engine: Some("google".into()),
            theme: Some("dark".into()),
            ..Default::default()
        })
        .unwrap();
    assert_eq!(updated_settings.default_search_engine, "google");
    assert_eq!(updated_settings.theme, "dark");
}

#[test]
fn privacy_groups_extended_settings_and_backup() {
    let db = Database::open_in_memory().unwrap();

    // Extended settings & reset
    let updated = db
        .update_settings(UpdateSettingsData {
            default_search_engine: Some("brave".into()),
            accent_preset: Some("ide-tokyo-night".into()),
            browser_font: Some("jetbrains-mono".into()),
            default_zoom: Some(250), // clamped to 200
            startup_behavior: Some("custom-urls".into()),
            startup_custom_urls: Some(vec!["https://github.com".into()]),
            new_tab_page: Some("start-page".into()),
            favorites_bar: Some("always".into()),
            sleep_timeout_minutes: Some(1), // clamped to 5
            ..Default::default()
        })
        .unwrap();
    assert_eq!(updated.default_search_engine, "brave");
    assert_eq!(updated.accent_preset.as_deref(), Some("ide-tokyo-night"));
    assert_eq!(updated.browser_font.as_deref(), Some("jetbrains-mono"));
    assert_eq!(updated.default_zoom, Some(200));
    assert_eq!(updated.sleep_timeout_minutes, Some(5));
    assert_eq!(
        updated.startup_custom_urls,
        Some(vec!["https://github.com".into()])
    );

    let reset = db.reset_settings().unwrap();
    assert_eq!(reset.default_search_engine, "duckduckgo");
    assert_eq!(reset.default_zoom, Some(100));

    // Privacy Shield prefs + whitelist
    let initial_privacy = db.get_privacy_state().unwrap();
    assert_eq!(initial_privacy.master_status, "ACTIVE");

    let whitelisted = db.toggle_privacy_whitelist("https://example.com").unwrap();
    assert_eq!(
        whitelisted.prefs.whitelisted_origins,
        vec!["https://example.com".to_string()]
    );
    let partial = db
        .update_privacy_prefs(UpdatePrivacyShieldPrefs {
            ad_blocker_enabled: Some(false),
            proxy_mode: Some("custom".into()),
            proxy_url: Some("socks5://127.0.0.1:9050".into()),
            ..Default::default()
        })
        .unwrap();
    assert_eq!(partial.master_status, "PARTIALLY_ACTIVE");
    assert_eq!(partial.prefs.proxy_mode, "custom");

    // Tab groups CRUD
    let space = db
        .create_space(CreateSpaceData {
            name: "Main".into(),
            isolated: Some(true),
            ..Default::default()
        })
        .unwrap();
    assert_eq!(space.isolated, Some(true));
    let group = db
        .create_tab_group(CreateTabGroupData {
            space_id: space.id.clone(),
            name: "Research".into(),
            color: Some("#8b5cf6".into()),
            ..Default::default()
        })
        .unwrap();
    let updated_group = db
        .update_tab_group(
            &group.id,
            UpdateTabGroupData {
                collapsed: Some(true),
                open_links_in_group: Some(true),
                ..Default::default()
            },
        )
        .unwrap();
    assert!(updated_group.collapsed);
    assert!(updated_group.open_links_in_group);
    assert_eq!(db.list_tab_groups(&space.id).unwrap().len(), 1);
    assert!(db.remove_tab_group(&group.id).unwrap());
    assert!(db.list_tab_groups(&space.id).unwrap().is_empty());

    // Backup export + import into a fresh DB
    db.save_note(&space.id, "Desktop parity note").unwrap();
    db.add_bookmark(AddBookmarkData {
        url: "https://kunlong.app".into(),
        title: "Kunlong".into(),
        ..Default::default()
    })
    .unwrap();

    let exported = db
        .export_backup(ExportBackupOptions { categories: None })
        .unwrap();
    assert_eq!(exported.counts.spaces, 1);
    assert_eq!(exported.counts.bookmarks, 1);
    assert_eq!(exported.counts.notes, 1);

    let db2 = Database::open_in_memory().unwrap();
    let imported = db2.import_backup(&exported.json, "replace").unwrap();
    assert!(imported.success);
    assert_eq!(imported.counts.spaces, 1);
    assert_eq!(imported.counts.bookmarks, 1);
    assert_eq!(db2.get_note(&space.id).unwrap(), "Desktop parity note");
    assert_eq!(
        db2.get_privacy_state().unwrap().prefs.proxy_mode,
        "custom"
    );
}

#[test]
fn desktop_parity_settings_fields_and_reset() {
    let db = Database::open_in_memory().unwrap();

    let defaults = db.get_settings().unwrap();
    assert_eq!(defaults.shortcuts, Some(HashMap::new()));
    assert_eq!(defaults.spellcheck_languages, Some(Vec::new()));
    assert_eq!(defaults.download_path, None);
    assert_eq!(defaults.open_folder_on_download, Some(false));
    assert_eq!(defaults.tab_layout.as_deref(), Some("sidebar"));
    assert_eq!(defaults.ai_model, None);

    let mut shortcuts = HashMap::new();
    shortcuts.insert("new-tab".to_string(), vec!["Ctrl+T".to_string()]);
    let updated = db
        .update_settings(UpdateSettingsData {
            shortcuts: Some(shortcuts.clone()),
            spellcheck_languages: Some(vec!["en-US".into(), "fr-FR".into()]),
            download_path: Some("/tmp/downloads".into()),
            open_folder_on_download: Some(true),
            tab_layout: Some("topbar".into()),
            ai_model: Some("llama3.2".into()),
            ..Default::default()
        })
        .unwrap();

    assert_eq!(updated.shortcuts, Some(shortcuts.clone()));
    assert_eq!(
        updated.spellcheck_languages,
        Some(vec!["en-US".into(), "fr-FR".into()])
    );
    assert_eq!(updated.download_path.as_deref(), Some("/tmp/downloads"));
    assert_eq!(updated.open_folder_on_download, Some(true));
    assert_eq!(updated.tab_layout.as_deref(), Some("topbar"));
    assert_eq!(updated.ai_model.as_deref(), Some("llama3.2"));

    // Confirm persistence via fresh read
    let reread = db.get_settings().unwrap();
    assert_eq!(reread.shortcuts, Some(shortcuts));
    assert_eq!(reread.tab_layout.as_deref(), Some("topbar"));

    let reset = db.reset_settings().unwrap();
    assert_eq!(reset.shortcuts, Some(HashMap::new()));
    assert_eq!(reset.spellcheck_languages, Some(Vec::new()));
    assert_eq!(reset.download_path, None);
    assert_eq!(reset.open_folder_on_download, Some(false));
    assert_eq!(reset.tab_layout.as_deref(), Some("sidebar"));
    assert_eq!(reset.ai_model, None);
}

#[test]
fn settings_migration_from_legacy_schema() {
    let tmp_dir = std::env::temp_dir().join(format!("kunlong-mig-{}", uuid::Uuid::new_v4()));
    std::fs::create_dir_all(&tmp_dir).unwrap();
    let db_path = tmp_dir.join("legacy.db");

    {
        let conn = rusqlite::Connection::open(&db_path).unwrap();
        conn.execute_batch(
            "CREATE TABLE settings (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                default_search_engine TEXT NOT NULL,
                theme TEXT NOT NULL,
                sidebar_collapsed INTEGER NOT NULL DEFAULT 0,
                blur_links INTEGER,
                accent_preset TEXT,
                web_color_scheme TEXT,
                safe_browsing INTEGER,
                language TEXT,
                updated_at TEXT NOT NULL
            );
            INSERT INTO settings (id, user_id, default_search_engine, theme, sidebar_collapsed, updated_at)
            VALUES ('default-settings', 'local-user', 'google', 'light', 1, '2026-01-01T00:00:00Z');",
        )
        .unwrap();
    }

    let db = Database::open(&db_path).unwrap();
    let loaded = db.get_settings().unwrap();
    assert_eq!(loaded.default_search_engine, "google");
    assert_eq!(loaded.theme, "light");
    assert!(loaded.sidebar_collapsed);
    assert_eq!(loaded.shortcuts, None);
    assert_eq!(loaded.tab_layout, None);

    let updated = db
        .update_settings(UpdateSettingsData {
            tab_layout: Some("topbar".into()),
            open_folder_on_download: Some(true),
            ..Default::default()
        })
        .unwrap();
    assert_eq!(updated.tab_layout.as_deref(), Some("topbar"));
    assert_eq!(updated.open_folder_on_download, Some(true));

    let _ = std::fs::remove_dir_all(&tmp_dir);
}

#[test]
fn saved_splits_crud() {
    let db = Database::open_in_memory().unwrap();
    assert!(db.list_saved_splits().unwrap().is_empty());

    let split = db
        .save_split(SaveSplitData {
            name: "Docs & Repo".into(),
            primary: SavedSplitPane {
                url: "https://docs.rs".into(),
                title: "Docs.rs".into(),
            },
            secondary: SavedSplitPane {
                url: "https://github.com".into(),
                title: "GitHub".into(),
            },
            ratio: 0.99, // clamped to 0.85
        })
        .unwrap();

    assert_eq!(split.name, "Docs & Repo");
    assert!((split.ratio - 0.85).abs() < f64::EPSILON);

    let list = db.list_saved_splits().unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].primary.url, "https://docs.rs");

    assert!(db.save_split(SaveSplitData {
        name: "   ".into(),
        primary: split.primary.clone(),
        secondary: split.secondary.clone(),
        ratio: 0.5,
    }).is_err());

    assert!(db.remove_saved_split(&split.id).unwrap());
    assert!(!db.remove_saved_split(&split.id).unwrap());
    assert!(db.list_saved_splits().unwrap().is_empty());
}

#[test]
fn downloads_crud() {
    let db = Database::open_in_memory().unwrap();
    assert!(db.list_downloads().unwrap().is_empty());

    let d1 = db
        .add_download(AddDownloadData {
            filename: "report.pdf".into(),
            save_path: "/downloads/report.pdf".into(),
            total_bytes: Some(2048),
            received_bytes: Some(2048),
            state: Some("completed".into()),
            start_time: Some("2026-12-01T10:00:00Z".into()),
            url: Some("https://example.com/report.pdf".into()),
            ..Default::default()
        })
        .unwrap();

    let d2 = db
        .add_download(AddDownloadData {
            filename: "archive.zip".into(),
            save_path: "/downloads/archive.zip".into(),
            total_bytes: Some(-10), // clamped to 0
            start_time: Some("2026-12-01T11:00:00Z".into()),
            ..Default::default()
        })
        .unwrap();
    assert_eq!(d2.total_bytes, 0);
    assert_eq!(d2.state, "completed");

    let list = db.list_downloads().unwrap();
    assert_eq!(list.len(), 2);
    assert_eq!(list[0].id, d2.id); // newest first
    assert_eq!(list[1].id, d1.id);

    assert!(db.remove_download(&d1.id).unwrap());
    assert_eq!(db.list_downloads().unwrap().len(), 1);

    assert!(db.clear_downloads().unwrap());
    assert!(db.list_downloads().unwrap().is_empty());

    assert!(db.add_download(AddDownloadData {
        filename: "  ".into(),
        ..Default::default()
    }).is_err());
}
