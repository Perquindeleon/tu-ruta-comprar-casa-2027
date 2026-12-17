-- ============================================================================
-- PENDING AUTHORIZATION: DO NOT APPLY TO PRODUCTION D1 IN PHASE 1
-- Tu Ruta 55+ — Future Alerts & Subscribers Schema (Phase 2+)
-- ============================================================================

CREATE TABLE IF NOT EXISTS ruta55_alert_subscribers (
  id TEXT PRIMARY KEY,
  name TEXT,
  email_hash TEXT NOT NULL UNIQUE,
  email_encrypted TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  categories_json TEXT NOT NULL DEFAULT '[]',
  language TEXT NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'en')),
  consent_granted INTEGER NOT NULL DEFAULT 0 CHECK (consent_granted IN (0, 1)),
  consent_timestamp TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (
    status IN ('pending_verification', 'active', 'unsubscribed')
  ),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ruta55_alerts_jurisdiction
  ON ruta55_alert_subscribers (jurisdiction, status);
