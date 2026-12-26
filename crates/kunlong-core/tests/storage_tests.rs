use kunlong_core::{
    AddBookmarkData, CreateSpaceData, CreateTabData, Database, HistoryClearRange,
    HistoryFilterOptions, RecordVisitData, UpdateBookmarkData, UpdateSettingsData,
    UpdateSpaceData, UpdateTabData,
};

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
