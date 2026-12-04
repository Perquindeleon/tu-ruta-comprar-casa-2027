-- Persistent, shared admission limits for administrative login only.
-- No passwords, raw IP addresses, client records or financial answers.
CREATE TABLE IF NOT EXISTS admin_login_limits (
  key_hash TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL CHECK (attempts > 0),
  window_ends INTEGER NOT NULL,
  request_id TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_login_limits_expiry
  ON admin_login_limits(window_ends);
