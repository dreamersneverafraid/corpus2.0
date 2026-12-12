-- Corpus — saved plans
--
-- One row per saved plan. The row holds the INPUTS (profile + assumptions),
-- not the computed output: the engine recomputes on load, so a saved plan
-- never carries stale numbers from an older version of the maths. A small
-- summary of the headline figures at save time is kept alongside, so you can
-- see what it said then and notice if anything has moved since.

CREATE TABLE IF NOT EXISTS plans (
  id          TEXT PRIMARY KEY,          -- 10-char random share code
  created_at  TEXT NOT NULL,             -- ISO timestamp, UTC
  profile     TEXT NOT NULL,             -- JSON: the user's inputs
  assumptions TEXT NOT NULL,             -- JSON: the rates in force at save time
  summary     TEXT                       -- JSON: headline numbers at save time
);

CREATE INDEX IF NOT EXISTS plans_created_at ON plans (created_at);
