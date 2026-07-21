-- Libreria pianeti pre-generati (cold start visivo)
CREATE TABLE IF NOT EXISTS planet_library (
  id TEXT PRIMARY KEY,
  planet_type TEXT NOT NULL,   -- rocky|gaseous|aquatic|desert|arctic|volcanic
  palette_primary TEXT NOT NULL,
  spritesheet_url TEXT NOT NULL,
  anchor_url TEXT NOT NULL,
  frame_count INTEGER NOT NULL DEFAULT 4,
  frame_width INTEGER NOT NULL DEFAULT 96,
  frame_height INTEGER NOT NULL DEFAULT 96,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_planet_library_type ON planet_library(planet_type);
