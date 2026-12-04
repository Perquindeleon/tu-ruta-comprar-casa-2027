-- Migration 0001: Initial schema for Perquin — Web y Contenido Realtor Portal

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  request_code TEXT UNIQUE NOT NULL,
  client_submission_id TEXT,
  dedup_key TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  answers_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('received','under_review','changes_requested','approved','in_production')),
  current_version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Enforce active-only deduplication so completed (in_production) projects do not block future requests
CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_active_dedup
  ON projects(dedup_key)
  WHERE status != 'in_production';

CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_client_submission_id
  ON projects(client_submission_id)
  WHERE client_submission_id IS NOT NULL AND status != 'in_production';

CREATE INDEX IF NOT EXISTS idx_projects_updated_at
  ON projects(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_projects_status
  ON projects(status);

CREATE TABLE IF NOT EXISTS proposals (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  token TEXT UNIQUE NOT NULL,
  content_json TEXT NOT NULL,
  pdf_filename TEXT,
  pdf_size_bytes INTEGER,
  pdf_storage_key TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(project_id, version)
);

CREATE INDEX IF NOT EXISTS idx_proposals_token
  ON proposals(token);

CREATE INDEX IF NOT EXISTS idx_proposals_project_version
  ON proposals(project_id, version DESC);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  proposal_id TEXT NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  decision TEXT NOT NULL CHECK(decision IN ('changes_requested','approved')),
  approver_name TEXT NOT NULL,
  comments TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_project_version
  ON feedback(project_id, version, created_at DESC);

CREATE TABLE IF NOT EXISTS proposal_pdfs (
  storage_key TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL UNIQUE REFERENCES proposals(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL
);
