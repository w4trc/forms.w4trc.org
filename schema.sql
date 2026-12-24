CREATE TABLE IF NOT EXISTS w1aw_signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time_slot TEXT NOT NULL,
  name TEXT NOT NULL,
  callsign TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS field_day_signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  callsign TEXT NOT NULL,
  num_people INTEGER NOT NULL DEFAULT 1,
  potluck_item TEXT NOT NULL DEFAULT '',
  created_at TEXT
);
  
CREATE TABLE IF NOT EXISTS picnic_signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  callsign TEXT NOT NULL DEFAULT '',
  num_people INTEGER NOT NULL DEFAULT 1,
  bringing_item TEXT NOT NULL DEFAULT '',
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS net_suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  callsign TEXT,
  suggested_datetime TEXT NOT NULL,
  comments TEXT,
  willing_net_control INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Membership Survey. Contact fields are optional (anonymous responses leave them NULL).
-- `answers` is a JSON object keyed by question id from public/survey-questions.js.
CREATE TABLE IF NOT EXISTS survey_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  callsign TEXT,
  email TEXT,
  phone TEXT,
  contact_ok INTEGER NOT NULL DEFAULT 0,
  answers TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- `name` holds "name or callsign". `callsign` is legacy (early RSVPs only had a callsign).
-- Existing databases: run migrations/2026-11-christmas-party-potluck.sql once.
CREATE TABLE IF NOT EXISTS christmas_party_signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT '',
  callsign TEXT NOT NULL DEFAULT '',
  num_people INTEGER NOT NULL DEFAULT 1,
  bringing_item TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Post-hunt reports from /fox-hunt. hunt_date is YYYY-MM-DD.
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

-- Submissions from /member-spotlight. photo_key is the object name in the w4trc-forms-uploads R2 bucket.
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

-- Spam protection (functions/_limit.js). `key` is a keyed hash that changes every hour. Rows are deleted after the hour.
CREATE TABLE IF NOT EXISTS submission_limits (
  key TEXT PRIMARY KEY,
  hour INTEGER NOT NULL,
  count INTEGER NOT NULL
);
