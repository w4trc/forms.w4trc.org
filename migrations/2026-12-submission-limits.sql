-- Spam protection: counts how many forms each connection sends in an hour. Rows are deleted after the hour.
-- Run once: npx wrangler d1 execute w4trc-forms --remote --file=migrations/2026-12-submission-limits.sql
CREATE TABLE IF NOT EXISTS submission_limits (
  key TEXT PRIMARY KEY,
  hour INTEGER NOT NULL,
  count INTEGER NOT NULL
);
