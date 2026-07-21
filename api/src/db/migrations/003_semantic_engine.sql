-- Insight generati dal Ragionatore Contestuale
CREATE TABLE IF NOT EXISTS insights (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  planet_ids TEXT NOT NULL DEFAULT '[]',
  seen INTEGER NOT NULL DEFAULT 0,
  surface_layer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Proposte di fusione pianeti
CREATE TABLE IF NOT EXISTS planet_merge_proposals (
  id TEXT PRIMARY KEY,
  planet_a_id TEXT NOT NULL REFERENCES planets(id),
  planet_b_id TEXT NOT NULL REFERENCES planets(id),
  similarity_score REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  proposed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Proposte di divisione pianeti
CREATE TABLE IF NOT EXISTS planet_split_proposals (
  id TEXT PRIMARY KEY,
  planet_id TEXT NOT NULL REFERENCES planets(id),
  cluster_a TEXT NOT NULL,
  cluster_b TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  proposed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Energy events
CREATE TABLE IF NOT EXISTS energy_events (
  id TEXT PRIMARY KEY,
  planet_id TEXT NOT NULL REFERENCES planets(id),
  capture_id TEXT REFERENCES captures(id),
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  day_of_week INTEGER NOT NULL,
  hour_of_day INTEGER NOT NULL,
  capture_type TEXT NOT NULL,
  urgency TEXT,
  intent_completed INTEGER
);

-- Energy patterns settimanali
CREATE TABLE IF NOT EXISTS energy_patterns (
  id TEXT PRIMARY KEY,
  computed_at TEXT NOT NULL DEFAULT (datetime('now')),
  week_start TEXT NOT NULL,
  peak_hours TEXT NOT NULL DEFAULT '[]',
  productive_days TEXT NOT NULL DEFAULT '[]',
  planet_activity TEXT NOT NULL DEFAULT '{}',
  insights TEXT NOT NULL DEFAULT '[]'
);

-- Indici
CREATE INDEX IF NOT EXISTS idx_insights_seen ON insights(seen);
CREATE INDEX IF NOT EXISTS idx_insights_surface ON insights(surface_layer);
CREATE INDEX IF NOT EXISTS idx_energy_events_planet ON energy_events(planet_id);
CREATE INDEX IF NOT EXISTS idx_merge_proposals_status ON planet_merge_proposals(status);
