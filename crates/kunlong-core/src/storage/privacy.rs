use super::{now_iso, CoreResult, Database};
use crate::models::{PrivacyEngineState, PrivacyShieldPrefs, PrivacyStats, UpdatePrivacyShieldPrefs};
use rusqlite::{params, OptionalExtension};

const DEFAULT_PRIVACY_ID: &str = "default-privacy";

fn compute_master_status(prefs: &PrivacyShieldPrefs) -> String {
    let core_flags = [
        prefs.ad_blocker_enabled,
        prefs.tracker_protection,
        prefs.https_only_mode,
        prefs.strip_tracking_params,
    ];
    let enabled = core_flags.iter().filter(|&&f| f).count();
    if enabled == core_flags.len() {
        "ACTIVE".to_string()
    } else if enabled == 0 {
        "OFF".to_string()
    } else {
        "PARTIALLY_ACTIVE".to_string()
    }
}

impl Database {
    pub fn get_privacy_state(&self) -> CoreResult<PrivacyEngineState> {
        let conn = self.lock()?;
        let row: Option<(String, String)> = conn
            .query_row(
                "SELECT prefs_json, stats_json FROM privacy_state WHERE id = ?1",
                params![DEFAULT_PRIVACY_ID],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()?;

        if let Some((prefs_json, stats_json)) = row {
            let prefs: PrivacyShieldPrefs =
                serde_json::from_str(&prefs_json).unwrap_or_default();
            let stats: PrivacyStats = serde_json::from_str(&stats_json).unwrap_or_default();
            let master_status = compute_master_status(&prefs);
            return Ok(PrivacyEngineState {
                prefs,
                master_status,
                stats,
            });
        }

        let prefs = PrivacyShieldPrefs::default();
        let stats = PrivacyStats::default();
        let prefs_json = serde_json::to_string(&prefs).unwrap_or_else(|_| "{}".to_string());
        let stats_json = serde_json::to_string(&stats).unwrap_or_else(|_| "{}".to_string());
        conn.execute(
            "INSERT INTO privacy_state (id, prefs_json, stats_json, updated_at) VALUES (?1, ?2, ?3, ?4)",
            params![DEFAULT_PRIVACY_ID, prefs_json, stats_json, now_iso()],
        )?;
        let master_status = compute_master_status(&prefs);
        Ok(PrivacyEngineState {
            prefs,
            master_status,
            stats,
        })
    }

    pub fn update_privacy_prefs(
        &self,
        data: UpdatePrivacyShieldPrefs,
    ) -> CoreResult<PrivacyEngineState> {
        let mut state = self.get_privacy_state()?;
        let p = &mut state.prefs;
        if let Some(v) = data.ad_blocker_enabled {
            p.ad_blocker_enabled = v;
        }
        if let Some(v) = data.tracker_protection {
            p.tracker_protection = v;
        }
        if let Some(v) = data.fingerprint_resistance {
            p.fingerprint_resistance = v;
        }
        if let Some(v) = data.https_only_mode {
            p.https_only_mode = v;
        }
        if let Some(v) = data.dns_over_https {
            p.dns_over_https = v;
        }
        if let Some(v) = data.doh_provider {
            p.doh_provider = v;
        }
        if let Some(v) = data.webrtc_protection {
            p.webrtc_protection = v;
        }
        if let Some(v) = data.global_privacy_control {
            p.global_privacy_control = v;
        }
        if let Some(v) = data.strip_tracking_params {
            p.strip_tracking_params = v;
        }
        if let Some(v) = data.block_third_party_cookies {
            p.block_third_party_cookies = v;
        }
        if let Some(v) = data.clear_cache_on_exit {
            p.clear_cache_on_exit = v;
        }
        if let Some(v) = data.block_pings {
            p.block_pings = v;
        }
        if let Some(v) = data.strict_referrer {
            p.strict_referrer = v;
        }
        if let Some(v) = data.spoof_language {
            p.spoof_language = v;
        }
        if let Some(v) = data.block_cookie_banners {
            p.block_cookie_banners = v;
        }
        if let Some(v) = data.proxy_mode {
            p.proxy_mode = v;
        }
        if let Some(v) = data.proxy_url {
            p.proxy_url = v;
        }
        if let Some(v) = data.whitelisted_origins {
            p.whitelisted_origins = v;
        }

        let master_status = compute_master_status(&state.prefs);
        self.write_privacy_state(&state.prefs, &state.stats)?;
        Ok(PrivacyEngineState {
            prefs: state.prefs,
            master_status,
            stats: state.stats,
        })
    }

    pub fn toggle_privacy_whitelist(&self, origin: &str) -> CoreResult<PrivacyEngineState> {
        let normalized = origin.trim().to_ascii_lowercase();
        if normalized.is_empty() {
            return self.get_privacy_state();
        }
        let mut state = self.get_privacy_state()?;
        if let Some(pos) = state
            .prefs
            .whitelisted_origins
            .iter()
            .position(|o| o.eq_ignore_ascii_case(&normalized))
        {
            state.prefs.whitelisted_origins.remove(pos);
        } else {
            state.prefs.whitelisted_origins.push(normalized);
        }
        let master_status = compute_master_status(&state.prefs);
        self.write_privacy_state(&state.prefs, &state.stats)?;
        Ok(PrivacyEngineState {
            prefs: state.prefs,
            master_status,
            stats: state.stats,
        })
    }

    pub fn reset_privacy_stats(&self) -> CoreResult<PrivacyEngineState> {
        let mut state = self.get_privacy_state()?;
        state.stats = PrivacyStats::default();
        self.write_privacy_state(&state.prefs, &state.stats)?;
        Ok(state)
    }

    pub(crate) fn write_privacy_state(
        &self,
        prefs: &PrivacyShieldPrefs,
        stats: &PrivacyStats,
    ) -> CoreResult<()> {
        let prefs_json = serde_json::to_string(prefs).unwrap_or_else(|_| "{}".to_string());
        let stats_json = serde_json::to_string(stats).unwrap_or_else(|_| "{}".to_string());
        let conn = self.lock()?;
        conn.execute(
            "INSERT OR REPLACE INTO privacy_state (id, prefs_json, stats_json, updated_at)
             VALUES (?1, ?2, ?3, ?4)",
            params![DEFAULT_PRIVACY_ID, prefs_json, stats_json, now_iso()],
        )?;
        Ok(())
    }
}
