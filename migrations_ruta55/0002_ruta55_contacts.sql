-- ============================================================================
-- Tu Ruta 55+ — Persistent Contacts & Independent Interests (RUTA55_DB)
-- Supports multiple independent interests per contact without overwriting
-- previous preferences, duplicate prevention, and consent audit trail.
-- ============================================================================

CREATE TABLE IF NOT EXISTS ruta55_contacts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  contact_hash TEXT NOT NULL UNIQUE,
  contact_encrypted TEXT NOT NULL,
  contact_masked TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'phone')),
  language TEXT NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'en')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ruta55_contact_interests (
  id TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES ruta55_contacts(id) ON DELETE CASCADE,
  interest TEXT NOT NULL CHECK (
    interest IN ('guia_55_plus', 'realtor_alerts', 'newsletter', 'general_alerts')
  ),
  source_form TEXT NOT NULL,
  source_path TEXT NOT NULL DEFAULT '/',
  language TEXT NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'en')),
  status TEXT NOT NULL DEFAULT 'registrada_pendiente_entrega' CHECK (
    status IN ('registrada_pendiente_entrega', 'registrada', 'confirmada', 'baja')
  ),
  consent_granted INTEGER NOT NULL DEFAULT 1 CHECK (consent_granted IN (0, 1)),
  consent_purpose TEXT NOT NULL,
  consent_timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (contact_id, interest)
);

CREATE INDEX IF NOT EXISTS idx_ruta55_contact_interests_lookup
  ON ruta55_contact_interests (interest, status, created_at);
