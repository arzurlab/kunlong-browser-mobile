use super::{now_iso, CoreResult, Database};
use crate::models::{
    HistoryClearRange, HistoryEntry, HistoryFilterOptions, HistoryListResult, RecordVisitData,
};
use chrono::{Duration, NaiveTime, Utc};
use rusqlite::{params, params_from_iter, types::Value, OptionalExtension, Row};
use uuid::Uuid;

fn row_to_history(row: &Row<'_>) -> rusqlite::Result<HistoryEntry> {
    Ok(HistoryEntry {
        id: row.get(0)?,
        url: row.get(1)?,
        title: row.get(2)?,
        favicon: row.get(3)?,
        visited_at: row.get(4)?,
        visit_count: row.get(5)?,
        space_id: row.get(6)?,
    })
}

impl Database {
    pub fn record_visit(&self, data: RecordVisitData) -> CoreResult<Option<HistoryEntry>> {
        let url = data.url.trim().to_string();
        if url.is_empty() {
            return Ok(None);
        }
        let title = data
            .title
            .map(|t| t.trim().to_string())
            .filter(|t| !t.is_empty())
            .unwrap_or_else(|| url.clone());
        let now = now_iso();

        let conn = self.lock()?;
        let existing: Option<HistoryEntry> = conn
            .query_row(
                "SELECT id, url, title, favicon, visited_at, visit_count, space_id
                 FROM history WHERE url = ?1",
                params![url],
                row_to_history,
            )
            .optional()?;

        if let Some(mut entry) = existing {
            entry.title = title;
            if data.favicon.is_some() {
                entry.favicon = data.favicon;
            }
            if data.space_id.is_some() {
                entry.space_id = data.space_id;
            }
            entry.visited_at = now;
            entry.visit_count += 1;

            conn.execute(
                "UPDATE history
                 SET title = ?1, favicon = ?2, visited_at = ?3, visit_count = ?4, space_id = ?5
                 WHERE id = ?6",
                params![
                    entry.title,
                    entry.favicon,
                    entry.visited_at,
                    entry.visit_count,
                    entry.space_id,
                    entry.id,
                ],
            )?;
            Ok(Some(entry))
        } else {
            let entry = HistoryEntry {
                id: Uuid::new_v4().to_string(),
                url,
                title,
                favicon: data.favicon,
                visited_at: now,
                visit_count: 1,
                space_id: data.space_id,
            };
            conn.execute(
                "INSERT INTO history (id, url, title, favicon, visited_at, visit_count, space_id)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    entry.id,
                    entry.url,
                    entry.title,
                    entry.favicon,
                    entry.visited_at,
                    entry.visit_count,
                    entry.space_id,
                ],
            )?;
            Ok(Some(entry))
        }
    }

    pub fn get_history(&self, options: Option<HistoryFilterOptions>) -> CoreResult<HistoryListResult> {
        let opts = options.unwrap_or_default();
        let mut clauses: Vec<String> = Vec::new();
        let mut bind_values: Vec<Value> = Vec::new();

        if let Some(q) = opts.query.map(|s| s.trim().to_lowercase()).filter(|s| !s.is_empty()) {
            let like = format!("%{q}%");
            clauses.push("(LOWER(url) LIKE ? OR LOWER(title) LIKE ?)".to_string());
            bind_values.push(Value::Text(like.clone()));
            bind_values.push(Value::Text(like));
        }
        if let Some(space_id) = opts.space_id.filter(|s| !s.trim().is_empty()) {
            clauses.push("space_id = ?".to_string());
            bind_values.push(Value::Text(space_id));
        }
        if let Some(start) = opts.start_date.filter(|s| !s.trim().is_empty()) {
            clauses.push("visited_at >= ?".to_string());
            bind_values.push(Value::Text(start));
        }
        if let Some(end) = opts.end_date.filter(|s| !s.trim().is_empty()) {
            clauses.push("visited_at <= ?".to_string());
            bind_values.push(Value::Text(end));
        }

        let where_sql = if clauses.is_empty() {
            String::new()
        } else {
            format!(" WHERE {}", clauses.join(" AND "))
        };

        let conn = self.lock()?;
        let count_sql = format!("SELECT COUNT(*) FROM history{where_sql}");
        let total: i64 = conn.query_row(
            &count_sql,
            params_from_iter(bind_values.iter().cloned()),
            |r| r.get(0),
        )?;

        let limit = opts.limit.unwrap_or(200).clamp(1, 2000);
        let offset = opts.offset.unwrap_or(0).max(0);
        let mut query_values = bind_values;
        query_values.push(Value::Integer(limit));
        query_values.push(Value::Integer(offset));

        let select_sql = format!(
            "SELECT id, url, title, favicon, visited_at, visit_count, space_id
             FROM history{where_sql}
             ORDER BY visited_at DESC
             LIMIT ? OFFSET ?"
        );
        let mut stmt = conn.prepare(&select_sql)?;
        let rows = stmt.query_map(params_from_iter(query_values), row_to_history)?;
        let entries = rows.collect::<Result<Vec<_>, _>>()?;

        Ok(HistoryListResult { entries, total })
    }

    pub fn search_history(&self, query: &str, limit: Option<i64>) -> CoreResult<Vec<HistoryEntry>> {
        let result = self.get_history(Some(HistoryFilterOptions {
            query: Some(query.to_string()),
            limit: Some(limit.unwrap_or(20)),
            ..Default::default()
        }))?;
        Ok(result.entries)
    }

    pub fn delete_history_item(&self, id: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let changed = conn.execute("DELETE FROM history WHERE id = ?1", params![id])?;
        Ok(changed > 0)
    }

    pub fn delete_history_by_url(&self, url: &str) -> CoreResult<bool> {
        let conn = self.lock()?;
        let changed = conn.execute("DELETE FROM history WHERE url = ?1", params![url.trim()])?;
        Ok(changed > 0)
    }

    pub fn clear_history(&self, range: Option<HistoryClearRange>) -> CoreResult<bool> {
        let conn = self.lock()?;
        let now = Utc::now();
        match range.unwrap_or(HistoryClearRange::All) {
            HistoryClearRange::All => {
                conn.execute("DELETE FROM history", [])?;
            }
            HistoryClearRange::LastHour => {
                let cutoff = (now - Duration::hours(1)).to_rfc3339();
                conn.execute("DELETE FROM history WHERE visited_at >= ?1", params![cutoff])?;
            }
            HistoryClearRange::Today => {
                let midnight = now
                    .date_naive()
                    .and_time(NaiveTime::MIN)
                    .and_utc()
                    .to_rfc3339();
                conn.execute(
                    "DELETE FROM history WHERE visited_at >= ?1",
                    params![midnight],
                )?;
            }
            HistoryClearRange::Last7Days => {
                let cutoff = (now - Duration::days(7)).to_rfc3339();
                conn.execute("DELETE FROM history WHERE visited_at >= ?1", params![cutoff])?;
            }
        }
        Ok(true)
    }
}
