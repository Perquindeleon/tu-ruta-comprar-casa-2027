-- ============================================================================
-- Tu Ruta 55+ — Independent Cloudflare D1 Schema (Binding: RUTA55_DB)
-- Databases: ruta55-preview & ruta55-production (isolated from Realtors DB)
-- ============================================================================

CREATE TABLE IF NOT EXISTS ruta55_alert_subscribers (
  id TEXT PRIMARY KEY,
  email_hash TEXT NOT NULL UNIQUE,
  email_encrypted TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  categories_json TEXT NOT NULL DEFAULT '[]',
  language TEXT NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'en')),
  consent_granted INTEGER NOT NULL DEFAULT 0 CHECK (consent_granted IN (0, 1)),
  consent_timestamp TEXT NOT NULL,
  confirmation_token_hash TEXT,
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (
    status IN ('pending_verification', 'active', 'unsubscribed')
  ),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ruta55_alerts_jurisdiction
  ON ruta55_alert_subscribers (jurisdiction, status);

CREATE TABLE IF NOT EXISTS ruta55_missing_help_requests (
  id TEXT PRIMARY KEY,
  jurisdiction TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'en')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'resolved')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ruta55_incorrect_reports (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL DEFAULT '',
  jurisdiction TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'en')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'resolved')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ruta55_contact_messages (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  reply_email_encrypted TEXT,
  consent_granted INTEGER NOT NULL DEFAULT 0 CHECK (consent_granted IN (0, 1)),
  language TEXT NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'en')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'resolved')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Strictly aggregated non-PII daily counters (no medical, financial, immigration, or free-text queries)
CREATE TABLE IF NOT EXISTS ruta55_stats_daily (
  stat_date TEXT NOT NULL,
  metric_type TEXT NOT NULL,
  metric_key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (stat_date, metric_type, metric_key)
);

CREATE INDEX IF NOT EXISTS idx_ruta55_stats_date
  ON ruta55_stats_daily (stat_date, metric_type);
