-- One row per trip somebody chose to share (D-116). No address, no id, no time finer than the day it arrived.
CREATE TABLE IF NOT EXISTS report (
  received_day TEXT NOT NULL,  -- YYYY-MM-DD, UTC
  body TEXT NOT NULL           -- the TripTotals JSON, exactly as validated
);
