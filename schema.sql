CREATE TABLE IF NOT EXISTS club_data (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  version INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL
);
INSERT OR IGNORE INTO club_data (id, version, data)
VALUES (1, 0, '{"players":[],"matches":[]}');
