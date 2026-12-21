-- Fox hunt: table for post-hunt reports (/fox-hunt).
-- Run once: npx wrangler d1 execute w4trc-forms --remote --file=migrations/2026-12-fox-hunt-reports.sql
CREATE TABLE IF NOT EXISTS fox_hunt_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  callsign TEXT NOT NULL,
  hunt_date TEXT,
  location TEXT,
  num_teams INTEGER NOT NULL,
  winner TEXT NOT NULL,
  participants TEXT NOT NULL,
  comments TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
