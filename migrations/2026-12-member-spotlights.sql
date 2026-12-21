-- Member spotlight: table for submissions from /member-spotlight.
-- photo_key is the object name in the w4trc-forms-uploads R2 bucket.
-- Run once: npx wrangler d1 execute w4trc-forms --remote --file=migrations/2026-12-member-spotlights.sql
CREATE TABLE IF NOT EXISTS member_spotlights (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  callsign TEXT NOT NULL,
  email TEXT NOT NULL,
  licensed TEXT NOT NULL,
  story TEXT NOT NULL,
  favorite TEXT NOT NULL,
  memorable TEXT,
  off_air TEXT,
  fun_fact TEXT,
  video_interest INTEGER NOT NULL DEFAULT 0,
  photo_key TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
