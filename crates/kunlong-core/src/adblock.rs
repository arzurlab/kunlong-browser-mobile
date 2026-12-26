//! Lightweight pure-Rust ad/tracker blocker wrapper.
//!
//! Designed as a clean seam where `adblock` (Brave's `adblock-rust`) can be
//! plugged in behind a Cargo feature without changing caller APIs.

use std::collections::HashSet;

#[derive(Debug, Default)]
pub struct AdBlocker {
    blocked_domains: HashSet<String>,
    enabled: bool,
}

impl AdBlocker {
    pub fn new(enabled: bool) -> Self {
        Self {
            blocked_domains: HashSet::new(),
            enabled,
        }
    }

    pub fn is_enabled(&self) -> bool {
        self.enabled
    }

    pub fn set_enabled(&mut self, enabled: bool) {
        self.enabled = enabled;
    }

    pub fn add_blocked_domain(&mut self, domain: impl Into<String>) {
        let normalized = domain.into().trim().to_ascii_lowercase();
        if !normalized.is_empty() {
            self.blocked_domains.insert(normalized);
        }
    }

    pub fn rule_count(&self) -> usize {
        self.blocked_domains.len()
    }

    pub fn should_block(&self, url: &str) -> bool {
        if !self.enabled || self.blocked_domains.is_empty() {
            return false;
        }
        let Some(host) = extract_host(url) else {
            return false;
        };
        if self.blocked_domains.contains(host) {
            return true;
        }
        // Check parent domains (e.g. ads.example.com matches example.com)
        let mut remainder = host;
        while let Some(pos) = remainder.find('.') {
            remainder = &remainder[pos + 1..];
            if self.blocked_domains.contains(remainder) {
                return true;
            }
        }
        false
    }
}

fn extract_host(url: &str) -> Option<&str> {
    let trimmed = url.trim();
    let after_scheme = trimmed
        .split_once("://")
        .map(|(_, rest)| rest)
        .unwrap_or(trimmed);
    let authority = after_scheme.split(['/', '?', '#']).next()?;
    let host_port = authority.rsplit('@').next()?;
    let host = host_port.split(':').next()?;
    if host.is_empty() {
        None
    } else {
        Some(host)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blocks_exact_and_subdomains() {
        let mut blocker = AdBlocker::new(true);
        blocker.add_blocked_domain("doubleclick.net");
        blocker.add_blocked_domain("ads.example.com");

        assert!(blocker.should_block("https://doubleclick.net/pixel"));
        assert!(blocker.should_block("https://stats.g.doubleclick.net/r/collect"));
        assert!(blocker.should_block("https://ads.example.com/banner.js"));
        assert!(!blocker.should_block("https://example.com/index.html"));

        blocker.set_enabled(false);
        assert!(!blocker.should_block("https://doubleclick.net/pixel"));
    }
}
