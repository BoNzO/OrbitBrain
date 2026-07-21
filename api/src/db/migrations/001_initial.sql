-- api/src/db/migrations/001_initial.sql

-- PIANETI: ogni pianeta è un Mondo cognitivo dell'utente
CREATE TABLE IF NOT EXISTS planets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  theme_summary TEXT,                      -- Una frase che descrive il tema
  stage TEXT NOT NULL DEFAULT 'NEBULOSA',  -- NEBULOSA|PROTO_PIANETA|PIANETA|SISTEMA|GALASSIA
  orbital_distance REAL NOT NULL DEFAULT 1.0, -- 0=vicino/attivo, 1=lontano/dormiente
  mass REAL NOT NULL DEFAULT 0,            -- note_count × semantic_variety
  semantic_health REAL NOT NULL DEFAULT 1.0,  -- coerenza interna 0-1
  saturation_score REAL NOT NULL DEFAULT 0,
  saturation_detected_at TEXT,
  color_palette TEXT,                      -- JSON: { primary, secondary, accent, glow }
  visual_asset TEXT,                       -- JSON: sprite metadata
  genome TEXT,                             -- JSON: visual DNA
  stage_sprites TEXT NOT NULL DEFAULT '{}',
  last_note_at TEXT,
  confirmed INTEGER NOT NULL DEFAULT 0,    -- 0=proposto, 1=confermato dall'utente
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- NOTE: corpus testuale di ogni pianeta
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  planet_id TEXT REFERENCES planets(id),
  text TEXT NOT NULL,
  title TEXT,
  embedding TEXT,                          -- JSON float[]
  etere_indexed INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'capture',  -- 'capture'|'apple_notes'|'manual'|'paste'
  import_session_id TEXT,                  -- se importata
  original_date TEXT,                      -- data originale della nota (per import)
  original_tags TEXT,                      -- JSON: tag originali da Apple Notes
  cluster_id TEXT,                         -- sotto-tema nel pianeta
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- CAPTURE: eventi di input dell'utente (testo, voce, screenshot, link)
CREATE TABLE IF NOT EXISTS captures (
  id TEXT PRIMARY KEY,
  raw_text TEXT NOT NULL,
  audio_transcript TEXT,
  source TEXT NOT NULL DEFAULT 'text',
  planet_id TEXT REFERENCES planets(id),
  note_id TEXT REFERENCES notes(id),       -- nota generata da questa capture
  interpreted_type TEXT,                   -- 'intent'|'context'|'ambiguous'
  interpreted_content TEXT,
  clarification_asked INTEGER NOT NULL DEFAULT 0,
  clarification_text TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- INTENTS: cose da fare, legate a un pianeta
CREATE TABLE IF NOT EXISTS intents (
  id TEXT PRIMARY KEY,
  planet_id TEXT NOT NULL REFERENCES planets(id),
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',     -- 'open'|'done'|'archived'
  urgency TEXT NOT NULL DEFAULT 'indefinito', -- 'oggi'|'settimana'|'indefinito'
  snooze_until TEXT,
  source_capture_id TEXT REFERENCES captures(id),
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- IMPORT_SESSIONS: traccia ogni import di note esterne
CREATE TABLE IF NOT EXISTS import_sessions (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,                    -- 'apple_notes_enex'|'html'|'txt'|'paste'
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending'|'parsing'|'clustering'|'review'|'done'|'error'
  total_notes INTEGER NOT NULL DEFAULT 0,
  processed_notes INTEGER NOT NULL DEFAULT 0,
  planets_created INTEGER NOT NULL DEFAULT 0,
  planets_updated INTEGER NOT NULL DEFAULT 0,
  duplicates_detected INTEGER NOT NULL DEFAULT 0,
  proposed_planets TEXT NOT NULL DEFAULT '[]',  -- JSON: pianeti proposti, in attesa di conferma
  error_message TEXT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- DAILY SURFACE
CREATE TABLE IF NOT EXISTS daily_surfaces (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  slots TEXT NOT NULL DEFAULT '[]',
  feedback TEXT,
  generated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- SEMANTIC ENGINE STATE
CREATE TABLE IF NOT EXISTS semantic_engine_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),   -- singleton
  last_aggregation_at TEXT,
  pending_note_count INTEGER NOT NULL DEFAULT 0,
  last_insight_at TEXT
);

INSERT OR IGNORE INTO semantic_engine_state (id) VALUES (1);

-- PORTA OGGI HISTORY
CREATE TABLE IF NOT EXISTS porta_oggi_history (
  id TEXT PRIMARY KEY,
  planet_id TEXT NOT NULL REFERENCES planets(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_notes_planet ON notes(planet_id);
CREATE INDEX IF NOT EXISTS idx_notes_source ON notes(source);
CREATE INDEX IF NOT EXISTS idx_notes_etere ON notes(etere_indexed);
CREATE INDEX IF NOT EXISTS idx_captures_planet ON captures(planet_id);
CREATE INDEX IF NOT EXISTS idx_intents_planet ON intents(planet_id);
CREATE INDEX IF NOT EXISTS idx_intents_status ON intents(status);
CREATE INDEX IF NOT EXISTS idx_planets_stage ON planets(stage);
CREATE INDEX IF NOT EXISTS idx_planets_confirmed ON planets(confirmed);
