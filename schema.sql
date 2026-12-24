CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  mode TEXT,
  game_id TEXT,
  accuracy REAL,
  streak INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_events_type_created ON events (type, created_at);
CREATE INDEX IF NOT EXISTS idx_events_game ON events (game_id) WHERE type = 'round';
CREATE INDEX IF NOT EXISTS idx_events_visitor ON events (visitor_id);
