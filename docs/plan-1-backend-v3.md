# MIRROR v3 — Piano 1: Core Backend

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use `- [ ]` syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Goal:** Costruire il backend core di MIRROR v3. Rispetto alla v2, tre differenze principali:
- `creatures` → `planets` ovunque
- Tabella `notes` separata da `captures` (le note hanno storia, le capture sono eventi)
- Endpoint `/import` per Apple Notes (.enex, .html, .txt)

**Stack:** Node.js 20+, TypeScript 5, Fastify 4, better-sqlite3, OpenAI SDK (→ OpenCode Go), Vitest

---

## Struttura File

```
mirror/
└── api/
    ├── src/
    │   ├── server.ts
    │   ├── config.ts
    │   ├── types.ts
    │   ├── db/
    │   │   ├── client.ts
    │   │   ├── schema.ts
    │   │   └── migrations/
    │   │       └── 001_initial.sql
    │   ├── routes/
    │   │   ├── captures.ts
    │   │   ├── planets.ts
    │   │   ├── surface.ts
    │   │   └── import.ts           ← NUOVO
    │   ├── services/
    │   │   ├── capture.service.ts
    │   │   ├── planet.service.ts   ← era creature.service.ts
    │   │   ├── surface.service.ts
    │   │   └── import.service.ts   ← NUOVO
    │   └── agents/
    │       └── interpretation.agent.ts
    ├── tests/
    │   ├── db.test.ts
    │   ├── interpretation.agent.test.ts
    │   ├── planet.service.test.ts
    │   ├── capture.service.test.ts
    │   ├── surface.service.test.ts
    │   ├── import.service.test.ts  ← NUOVO
    │   └── integration.test.ts
    ├── package.json
    ├── tsconfig.json
    └── .env.example
```

---

## Task 1: Setup progetto

- [ ] **Step 1: Crea struttura cartelle**

```bash
mkdir -p mirror/api/src/{db/migrations,routes,services,agents}
mkdir -p mirror/api/tests
cd mirror
```

- [ ] **Step 2: Root workspace**

```json
// package.json (root)
{
  "name": "mirror",
  "version": "0.1.0",
  "private": true,
  "workspaces": ["api"],
  "scripts": {
    "dev": "npm run dev --workspace=api",
    "test": "npm run test --workspace=api"
  }
}
```

- [ ] **Step 3: API package**

```bash
cd api
npm init -y
npm install fastify @fastify/cors better-sqlite3 openai dotenv fast-xml-parser
npm install -D typescript @types/node @types/better-sqlite3 vitest tsx
```

- [ ] **Step 4: tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*", "tests/**/*"]
}
```

- [ ] **Step 5: .env.example**

```bash
OPENCODE_API_KEY=your_key
OPENCODE_BASE_URL=https://api.opencode.ai/v1
OPENCODE_MODEL=deepseek-v4-pro
DATABASE_PATH=./mirror.db
PORT=3001
NODE_ENV=development
```

- [ ] **Step 6: package.json scripts**

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "type": "module"
}
```

- [ ] **Step 7: Commit**

```bash
git init
echo "node_modules\n.env\n*.db\ndist" > .gitignore
git add . && git commit -m "feat: project setup v3"
```

---

## Task 2: Database schema

**File:** `api/src/db/migrations/001_initial.sql`

- [ ] **Step 1: Scrivi lo schema**

```sql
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
-- Diverso da captures: le note hanno storia, possono essere importate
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
-- Le capture vengono processate e diventano note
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
  completed_at TEXT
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
```

- [ ] **Step 2: DB client**

```typescript
// api/src/db/client.ts
import Database from 'better-sqlite3'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
let db: Database.Database | null = null

export function initDb(path: string = process.env.DATABASE_PATH ?? './mirror.db'): void {
  db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  const schema = readFileSync(join(__dirname, 'migrations/001_initial.sql'), 'utf-8')
  db.exec(schema)
}

export function getDb(): Database.Database {
  if (!db) throw new Error('Database not initialized. Call initDb() first.')
  return db
}

export function closeDb(): void {
  db?.close()
  db = null
}
```

- [ ] **Step 3: Test DB**

```typescript
// api/tests/db.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { initDb, getDb, closeDb } from '../src/db/client.js'

describe('Database', () => {
  beforeEach(() => initDb(':memory:'))
  afterEach(() => closeDb())

  it('creates all tables', () => {
    const db = getDb()
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]
    const names = tables.map(t => t.name)
    expect(names).toContain('planets')
    expect(names).toContain('notes')
    expect(names).toContain('captures')
    expect(names).toContain('intents')
    expect(names).toContain('import_sessions')
    expect(names).toContain('daily_surfaces')
  })
})
```

- [ ] **Step 4: Esegui test**

```bash
cd api && npx vitest run tests/db.test.ts
# Expected: PASS
```

- [ ] **Step 5: Commit**

```bash
git add api/src/db api/tests/db.test.ts
git commit -m "feat: v3 database schema - planets, notes, import_sessions"
```

---

## Task 3: Config e tipi

- [ ] **Step 1: Config**

```typescript
// api/src/config.ts
import 'dotenv/config'
export const config = {
  port: parseInt(process.env.PORT ?? '3001'),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  opencode: {
    apiKey: process.env.OPENCODE_API_KEY ?? '',
    baseUrl: process.env.OPENCODE_BASE_URL ?? 'https://api.opencode.ai/v1',
    model: process.env.OPENCODE_MODEL ?? 'deepseek-v4-pro',
  },
  db: { path: process.env.DATABASE_PATH ?? './mirror.db' },
  clerk: { secretKey: process.env.CLERK_SECRET_KEY ?? '' },
} as const
```

- [ ] **Step 2: Tipi condivisi**

```typescript
// api/src/types.ts

export type PlanetStage = 'NEBULOSA' | 'PROTO_PIANETA' | 'PIANETA' | 'SISTEMA' | 'GALASSIA'

export const STAGE_THRESHOLDS: Record<PlanetStage, number> = {
  NEBULOSA: 0,
  PROTO_PIANETA: 3,
  PIANETA: 11,
  SISTEMA: 31,
  GALASSIA: 81,
}

export const STAGE_LABELS: Record<PlanetStage, string> = {
  NEBULOSA: 'Nebulosa',
  PROTO_PIANETA: 'Proto-Pianeta',
  PIANETA: 'Pianeta',
  SISTEMA: 'Sistema',
  GALASSIA: 'Galassia',
}

export type OrbitalState = 'ATTIVO' | 'IN_CROCIERA' | 'IN_DERIVA' | 'GHIACCIATO' | 'RIAVVICINAMENTO'
export type CaptureSource = 'text' | 'voice' | 'screenshot' | 'camera' | 'clipboard' | 'link' | 'share'
export type NoteSource = 'capture' | 'apple_notes' | 'manual' | 'paste'
export type IntentUrgency = 'oggi' | 'settimana' | 'indefinito'
export type IntentStatus = 'open' | 'done' | 'archived'
export type SurfaceLayer = 'oggi' | 'settimana' | 'mente'
export type ImportSource = 'apple_notes_enex' | 'html' | 'txt' | 'paste'
export type ImportStatus = 'pending' | 'parsing' | 'clustering' | 'review' | 'done' | 'error'

export interface Planet {
  id: string
  name: string
  theme_summary: string | null
  stage: PlanetStage
  orbital_distance: number
  mass: number
  semantic_health: number
  saturation_score: number
  saturation_detected_at: string | null
  color_palette: PlanetPalette | null
  genome: PlanetGenome | null
  stage_sprites: Record<string, StageSpriteData>
  last_note_at: string | null
  confirmed: boolean
  created_at: string
  updated_at: string
}

export interface PlanetPalette {
  primary: string
  secondary: string
  accent: string
  glow: string
}

export interface PlanetGenome {
  planet_id: string
  name: string
  personality_profile: {
    dominant_themes: string[]
    energy_type: string
    emotional_tone: string
    corpus_entropy: number
  }
  visual_dna: {
    palette: PlanetPalette
    planet_type: 'rocky' | 'gaseous' | 'aquatic' | 'desert' | 'arctic' | 'volcanic'
    surface_features: string[]
    atmosphere_color: string
    ring_system: boolean
    moon_count: number
    luminosity: number
    animation_style: string
  }
  generation_params: {
    replicate_model: string
    base_seed: number
    style_tokens: string[]
    negative_tokens: string[]
  }
}

export interface StageSpriteData {
  spritesheet_url: string
  anchor_url: string
  frame_count: number
  frame_width: number
  frame_height: number
  animation_fps: number
}

export interface Note {
  id: string
  planet_id: string | null
  text: string
  title: string | null
  embedding: number[] | null
  etere_indexed: boolean
  source: NoteSource
  import_session_id: string | null
  original_date: string | null
  original_tags: string[]
  cluster_id: string | null
  created_at: string
}

export interface Capture {
  id: string
  raw_text: string
  audio_transcript: string | null
  source: CaptureSource
  planet_id: string | null
  note_id: string | null
  interpreted_type: 'intent' | 'context' | 'ambiguous' | null
  interpreted_content: string | null
  clarification_asked: boolean
  clarification_text: string | null
  created_at: string
}

export interface Intent {
  id: string
  planet_id: string
  text: string
  status: IntentStatus
  urgency: IntentUrgency
  snooze_until: string | null
  source_capture_id: string | null
  completed_at: string | null
  created_at: string
}

export interface SurfaceSlot {
  layer: SurfaceLayer
  planet_id: string
  type: 'intent' | 'note' | 'insight'
  content: string
  intent_id?: string
  reasoning: string
  manual_override?: boolean
}

export interface DailySurface {
  id: string
  date: string
  slots: SurfaceSlot[]
  feedback: 'centrata' | 'alcune_mancanze' | 'off_today' | null
  generated_at: string
  _protectedCount?: number
}

export interface ImportSession {
  id: string
  source: ImportSource
  status: ImportStatus
  total_notes: number
  processed_notes: number
  planets_created: number
  planets_updated: number
  duplicates_detected: number
  proposed_planets: ProposedPlanet[]
  error_message: string | null
  started_at: string
  completed_at: string | null
}

export interface ProposedPlanet {
  temp_id: string
  suggested_name: string
  theme_summary: string
  note_count: number
  sample_notes: string[]
}

export interface InterpretationResult {
  type: 'intent' | 'context' | 'ambiguous'
  content: string
  urgency?: IntentUrgency
  planet_hint?: string
  needs_clarification: boolean
  clarification_question?: string
}

export interface ParsedNote {
  text: string
  title: string | null
  original_date: string | null
  original_tags: string[]
  source: NoteSource
}
```

- [ ] **Step 3: Commit**

```bash
git add api/src/config.ts api/src/types.ts
git commit -m "feat: v3 config and types - planets, notes, import"
```

---

## Task 4: Interpretation Agent

Identico alla v2 — interpreta le capture singole.

- [ ] **Step 1: Test**

```typescript
// api/tests/interpretation.agent.test.ts
import { describe, it, expect, vi } from 'vitest'
import { interpretCapture } from '../src/agents/interpretation.agent.js'

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: { completions: { create: vi.fn() } }
  }))
}))

describe('interpretCapture', () => {
  it('classifies a clear intent', async () => {
    const OpenAI = (await import('openai')).default
    const mock = new OpenAI()
    vi.mocked(mock.chat.completions.create).mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({
        type: 'intent', content: 'Chiamare il dentista',
        urgency: 'settimana', planet_hint: 'salute',
        needs_clarification: false,
      }) } }]
    } as any)
    const result = await interpretCapture('devo chiamare il dentista', [])
    expect(result.type).toBe('intent')
    expect(result.needs_clarification).toBe(false)
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/agents/interpretation.agent.ts
import OpenAI from 'openai'
import { config } from '../config.js'
import type { InterpretationResult, IntentUrgency } from '../types.js'

const client = new OpenAI({ apiKey: config.opencode.apiKey, baseURL: config.opencode.baseUrl })

const SYSTEM_PROMPT = `Sei il motore cognitivo di MIRROR, un'app per persone con ADHD.
Interpreta i pensieri dell'utente. Rispondi SOLO con JSON valido:
{
  "type": "intent" | "context" | "ambiguous",
  "content": "versione pulita del pensiero",
  "urgency": "oggi" | "settimana" | "indefinito",
  "planet_hint": "tema in una parola",
  "needs_clarification": boolean,
  "clarification_question": "domanda breve se ambiguo"
}
- intent = qualcosa da fare
- context = informazione da ricordare
- ambiguous = chiedi UNA domanda, max 10 parole
- planet_hint = tema principale (es. "lavoro", "salute", "musica")`

export async function interpretCapture(
  rawText: string,
  existingPlanetNames: string[]
): Promise<InterpretationResult> {
  const context = existingPlanetNames.length > 0
    ? `\nPianeti esistenti: ${existingPlanetNames.join(', ')}`
    : ''

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Pensiero: "${rawText}"${context}` },
    ],
    temperature: 0.3,
    max_tokens: 300,
  })

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content ?? '{}')
    return {
      type: parsed.type ?? 'context',
      content: parsed.content ?? rawText,
      urgency: parsed.urgency as IntentUrgency | undefined,
      planet_hint: parsed.planet_hint,
      needs_clarification: parsed.needs_clarification ?? false,
      clarification_question: parsed.clarification_question,
    }
  } catch {
    return { type: 'context', content: rawText, needs_clarification: false }
  }
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/interpretation.agent.test.ts
git add api/src/agents api/tests/interpretation.agent.test.ts
git commit -m "feat: interpretation agent"
```

---

## Task 5: Planet Service

- [ ] **Step 1: Test**

```typescript
// api/tests/planet.service.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { initDb, closeDb, getDb } from '../src/db/client.js'
import { createPlanet, getAllPlanets, getPlanetById, checkEvolution, updateOrbitalDistance } from '../src/services/planet.service.js'

describe('PlanetService', () => {
  beforeEach(() => initDb(':memory:'))
  afterEach(() => closeDb())

  it('creates a planet in NEBULOSA stage', () => {
    const p = createPlanet('Musica')
    expect(p.stage).toBe('NEBULOSA')
    expect(p.confirmed).toBe(false)
  })

  it('evolves to PROTO_PIANETA at 3 notes', () => {
    const p = createPlanet('Test')
    const evolved = checkEvolution({ ...p, mass: 3 })
    expect(evolved.stage).toBe('PROTO_PIANETA')
  })

  it('updates orbital distance based on last note date', () => {
    const p = createPlanet('Test')
    const daysAgo5 = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    const updated = updateOrbitalDistance({ ...p, last_note_at: daysAgo5 })
    expect(updated.orbital_distance).toBeGreaterThan(0.5)
  })

  it('confirms a proposed planet', () => {
    const db = getDb()
    const p = createPlanet('Proposto')
    db.prepare('UPDATE planets SET confirmed = 1 WHERE id = ?').run(p.id)
    const confirmed = getPlanetById(p.id)
    expect(confirmed?.confirmed).toBe(true)
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/services/planet.service.ts
import { randomUUID } from 'crypto'
import { getDb } from '../db/client.js'
import type { Planet, PlanetStage } from '../types.js'
import { STAGE_THRESHOLDS } from '../types.js'

function rowToPlanet(row: Record<string, unknown>): Planet {
  return {
    ...row as Omit<Planet, 'color_palette' | 'genome' | 'stage_sprites' | 'confirmed'>,
    color_palette: row.color_palette ? JSON.parse(row.color_palette as string) : null,
    genome: row.genome ? JSON.parse(row.genome as string) : null,
    stage_sprites: JSON.parse((row.stage_sprites as string) ?? '{}'),
    confirmed: Boolean(row.confirmed),
  } as Planet
}

export function createPlanet(name: string, confirmed = false): Planet {
  const db = getDb()
  const id = randomUUID()
  db.prepare(`
    INSERT INTO planets (id, name, stage, orbital_distance, mass, confirmed)
    VALUES (?, ?, 'NEBULOSA', 1.0, 0, ?)
  `).run(id, name, confirmed ? 1 : 0)
  return getPlanetById(id)!
}

export function getPlanetById(id: string): Planet | null {
  const row = getDb().prepare('SELECT * FROM planets WHERE id = ?').get(id)
  return row ? rowToPlanet(row as Record<string, unknown>) : null
}

export function getAllPlanets(confirmedOnly = true): Planet[] {
  const sql = confirmedOnly
    ? 'SELECT * FROM planets WHERE confirmed = 1 ORDER BY orbital_distance ASC'
    : 'SELECT * FROM planets ORDER BY orbital_distance ASC'
  return getDb().prepare(sql).all().map(r => rowToPlanet(r as Record<string, unknown>))
}

export function checkEvolution(planet: Planet): Planet {
  const db = getDb()
  const stages = Object.entries(STAGE_THRESHOLDS) as [PlanetStage, number][]
  let newStage = planet.stage

  for (const [stage, threshold] of [...stages].reverse()) {
    if (planet.mass >= threshold) { newStage = stage; break }
  }

  if (newStage === planet.stage) return planet

  db.prepare(`UPDATE planets SET stage = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(newStage, planet.id)
  return { ...planet, stage: newStage }
}

export function updateOrbitalDistance(planet: Planet): Planet {
  if (!planet.last_note_at) return planet
  const db = getDb()

  const daysSince = (Date.now() - new Date(planet.last_note_at).getTime()) / (1000 * 60 * 60 * 24)
  // Orbita: 0=vicinissimo/oggi, 1=periferia/mese+
  const distance = Math.min(1, daysSince / 30)

  db.prepare(`UPDATE planets SET orbital_distance = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(distance, planet.id)
  return { ...planet, orbital_distance: distance }
}

export function incrementPlanetMass(planetId: string, amount = 1): void {
  const db = getDb()
  db.prepare(`
    UPDATE planets
    SET mass = mass + ?,
        last_note_at = datetime('now'),
        orbital_distance = 0,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(amount, planetId)
}

export function findBestPlanetMatch(hint: string, planets: Planet[]): Planet | null {
  if (planets.length === 0) return null
  const lower = hint.toLowerCase()
  return planets.find(p => p.name.toLowerCase().includes(lower)) ?? planets[0]
}

export function confirmPlanet(planetId: string): void {
  getDb().prepare(`UPDATE planets SET confirmed = 1, updated_at = datetime('now') WHERE id = ?`)
    .run(planetId)
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/planet.service.test.ts
git add api/src/services/planet.service.ts api/tests/planet.service.test.ts
git commit -m "feat: planet service - orbital mechanics and evolution"
```

---

## Task 6: Import Service (Apple Notes)

- [ ] **Step 1: Test**

```typescript
// api/tests/import.service.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { initDb, closeDb, getDb } from '../src/db/client.js'
import { parseEnex, parseTxt, createImportSession, addParsedNotes } from '../src/services/import.service.js'

describe('ImportService', () => {
  beforeEach(() => initDb(':memory:'))
  afterEach(() => closeDb())

  it('parses Apple Notes .enex format', () => {
    const enexXml = `<?xml version="1.0"?>
<en-export>
  <note>
    <title>Idee sul progetto</title>
    <content><![CDATA[<?xml version="1.0"?><!DOCTYPE en-note SYSTEM><en-note><p>Dobbiamo ripensare l'architettura</p></en-note>]]></content>
    <created>20240315T143022Z</created>
    <tag>lavoro</tag>
  </note>
  <note>
    <title>Lista della spesa</title>
    <content><![CDATA[<?xml version="1.0"?><!DOCTYPE en-note SYSTEM><en-note><p>Latte, pane, pasta</p></en-note>]]></content>
    <created>20240316T090000Z</created>
  </note>
</en-export>`

    const notes = parseEnex(enexXml)
    expect(notes).toHaveLength(2)
    expect(notes[0].title).toBe('Idee sul progetto')
    expect(notes[0].text).toContain('architettura')
    expect(notes[0].original_tags).toContain('lavoro')
    expect(notes[1].title).toBe('Lista della spesa')
  })

  it('parses plain text file with separator', () => {
    const txt = `Prima nota
Su più righe

---

Seconda nota
Anche questa su più righe`
    const notes = parseTxt(txt)
    expect(notes.length).toBeGreaterThanOrEqual(2)
    expect(notes[0].text).toContain('Prima nota')
  })

  it('creates an import session', () => {
    const session = createImportSession('apple_notes_enex')
    expect(session.id).toBeDefined()
    expect(session.status).toBe('pending')
  })

  it('adds parsed notes to database', () => {
    const db = getDb()
    const session = createImportSession('txt')
    const parsed = [
      { text: 'Nota uno', title: 'Uno', original_date: null, original_tags: [], source: 'apple_notes' as const },
      { text: 'Nota due', title: 'Due', original_date: null, original_tags: [], source: 'apple_notes' as const },
    ]
    addParsedNotes(session.id, parsed)
    const notes = db.prepare('SELECT * FROM notes WHERE import_session_id = ?').all(session.id)
    expect(notes).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/services/import.service.ts
import { randomUUID } from 'crypto'
import { XMLParser } from 'fast-xml-parser'
import { getDb } from '../db/client.js'
import type { ImportSession, ImportSource, ParsedNote } from '../types.js'

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  cdataPropName: '__cdata',
  isArray: (name) => name === 'note' || name === 'tag',
})

function stripEnNoteXml(cdata: string): string {
  return cdata
    .replace(/<\?xml[^>]*\?>/g, '')
    .replace(/<!DOCTYPE[^>]*>/g, '')
    .replace(/<en-note[^>]*>/g, '')
    .replace(/<\/en-note>/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|li|h[1-6])[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"')
    .split('\n').map(l => l.trim()).filter(Boolean).join('\n')
    .trim()
}

export function parseEnex(xml: string): ParsedNote[] {
  try {
    const parsed = xmlParser.parse(xml)
    const enExport = parsed['en-export'] ?? parsed
    const rawNotes = Array.isArray(enExport.note)
      ? enExport.note
      : enExport.note ? [enExport.note] : []

    return rawNotes
      .map((n: Record<string, unknown>) => {
        const cdataContent = (n.content as Record<string, unknown>)?.__cdata
          ?? (typeof n.content === 'string' ? n.content : '')

        const text = stripEnNoteXml(cdataContent as string)
        if (!text || text.length < 3) return null

        const rawDate = n.created as string | undefined
        const isoDate = rawDate
          ? rawDate.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, '$1-$2-$3T$4:$5:$6Z')
          : null

        const tags = Array.isArray(n.tag) ? n.tag.map(String)
          : n.tag ? [String(n.tag)] : []

        return {
          text,
          title: (n.title as string) ?? null,
          original_date: isoDate,
          original_tags: tags,
          source: 'apple_notes' as const,
        } satisfies ParsedNote
      })
      .filter(Boolean) as ParsedNote[]
  } catch (err) {
    throw new Error(`Failed to parse .enex: ${err}`)
  }
}

export function parseHtml(html: string): ParsedNote[] {
  const text = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|h[1-6])[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .split('\n').map(l => l.trim()).filter(Boolean).join('\n')
    .trim()

  if (!text) return []
  return [{ text, title: null, original_date: null, original_tags: [], source: 'apple_notes' as const }]
}

export function parseTxt(txt: string): ParsedNote[] {
  // Divide per separatori comuni: ---, ***, linee vuote multiple
  const blocks = txt
    .split(/\n(?:---|===|\*\*\*)\n|\n{3,}/)
    .map(b => b.trim())
    .filter(b => b.length > 10)

  if (blocks.length <= 1) {
    return [{ text: txt.trim(), title: null, original_date: null, original_tags: [], source: 'manual' as const }]
  }

  return blocks.map(b => ({
    text: b,
    title: b.split('\n')[0].slice(0, 80) || null,
    original_date: null,
    original_tags: [],
    source: 'manual' as const,
  }))
}

export function createImportSession(source: ImportSource): ImportSession {
  const db = getDb()
  const id = randomUUID()
  db.prepare(`
    INSERT INTO import_sessions (id, source, status)
    VALUES (?, ?, 'pending')
  `).run(id, source)
  return getImportSession(id)!
}

export function getImportSession(id: string): ImportSession | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM import_sessions WHERE id = ?').get(id) as Record<string, unknown> | null
  if (!row) return null
  return {
    ...row,
    proposed_planets: JSON.parse((row.proposed_planets as string) ?? '[]'),
  } as ImportSession
}

export function addParsedNotes(sessionId: string, notes: ParsedNote[]): void {
  const db = getDb()
  const insert = db.prepare(`
    INSERT INTO notes (id, text, title, source, import_session_id, original_date, original_tags)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)

  const insertMany = db.transaction((ns: ParsedNote[]) => {
    for (const n of ns) {
      insert.run(randomUUID(), n.text, n.title, n.source, sessionId,
        n.original_date, JSON.stringify(n.original_tags))
    }
  })

  insertMany(notes)

  db.prepare(`
    UPDATE import_sessions
    SET total_notes = total_notes + ?,
        status = 'parsing',
        updated_at = datetime('now')
    WHERE id = ?
  `).run(notes.length, sessionId)
}

export function updateImportStatus(
  sessionId: string,
  status: ImportSession['status'],
  extra?: Partial<ImportSession>
): void {
  const db = getDb()
  const fields = ['status = ?']
  const values: unknown[] = [status]

  if (extra?.proposed_planets !== undefined) {
    fields.push('proposed_planets = ?')
    values.push(JSON.stringify(extra.proposed_planets))
  }
  if (extra?.planets_created !== undefined) {
    fields.push('planets_created = ?')
    values.push(extra.planets_created)
  }
  if (extra?.processed_notes !== undefined) {
    fields.push('processed_notes = ?')
    values.push(extra.processed_notes)
  }
  if (status === 'done' || status === 'error') {
    fields.push('completed_at = datetime(\'now\')')
  }
  if (extra?.error_message !== undefined) {
    fields.push('error_message = ?')
    values.push(extra.error_message)
  }

  values.push(sessionId)
  db.prepare(`UPDATE import_sessions SET ${fields.join(', ')} WHERE id = ?`).run(...values)
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/import.service.test.ts
git add api/src/services/import.service.ts api/tests/import.service.test.ts
git commit -m "feat: import service - Apple Notes enex/html/txt parser"
```

---

## Task 7: Capture Service

- [ ] **Step 1: Test**

```typescript
// api/tests/capture.service.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { initDb, closeDb } from '../src/db/client.js'
import { processCapture } from '../src/services/capture.service.js'
import * as agent from '../src/agents/interpretation.agent.js'

vi.mock('../src/agents/interpretation.agent.js')

describe('CaptureService', () => {
  beforeEach(() => initDb(':memory:'))
  afterEach(() => closeDb())

  it('saves capture and creates note on existing planet', async () => {
    vi.mocked(agent.interpretCapture).mockResolvedValue({
      type: 'context', content: 'Info importante',
      planet_hint: 'lavoro', needs_clarification: false,
    })
    const result = await processCapture({ rawText: 'info lavoro', source: 'text' })
    expect(result.capture.id).toBeDefined()
    expect(result.needsClarification).toBe(false)
  })

  it('returns clarification when needed', async () => {
    vi.mocked(agent.interpretCapture).mockResolvedValue({
      type: 'ambiguous', content: '',
      needs_clarification: true, clarification_question: 'Da fare o da ricordare?',
    })
    const result = await processCapture({ rawText: 'quella cosa', source: 'text' })
    expect(result.needsClarification).toBe(true)
    expect(result.clarificationQuestion).toBeDefined()
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/services/capture.service.ts
import { randomUUID } from 'crypto'
import { getDb } from '../db/client.js'
import { interpretCapture } from '../agents/interpretation.agent.js'
import { getAllPlanets, createPlanet, findBestPlanetMatch, incrementPlanetMass, checkEvolution } from './planet.service.js'
import type { Capture, CaptureSource, Planet } from '../types.js'

interface ProcessCaptureInput {
  rawText: string
  source: CaptureSource
  audioTranscript?: string
}

interface ProcessCaptureResult {
  capture: Capture
  planet: Planet | null
  needsClarification: boolean
  clarificationQuestion?: string
  evolved: boolean
}

export async function processCapture(input: ProcessCaptureInput): Promise<ProcessCaptureResult> {
  const db = getDb()
  const planets = getAllPlanets()
  const planetNames = planets.map(p => p.name)
  const interpretation = await interpretCapture(input.rawText, planetNames)

  if (interpretation.needs_clarification) {
    const captureId = randomUUID()
    db.prepare(`
      INSERT INTO captures (id, raw_text, source, clarification_asked, clarification_text)
      VALUES (?, ?, ?, 1, ?)
    `).run(captureId, input.rawText, input.source, interpretation.clarification_question ?? null)
    const capture = db.prepare('SELECT * FROM captures WHERE id = ?').get(captureId) as Capture
    return { capture, planet: null, needsClarification: true, clarificationQuestion: interpretation.clarification_question, evolved: false }
  }

  // Trova o crea il pianeta
  let planet: Planet
  if (planets.length === 0) {
    planet = createPlanet(interpretation.planet_hint ?? 'Primo Mondo', false)
  } else if (interpretation.planet_hint) {
    planet = findBestPlanetMatch(interpretation.planet_hint, planets) ?? planets[0]
  } else {
    planet = planets[0]
  }

  // Crea la nota
  const noteId = randomUUID()
  db.prepare(`
    INSERT INTO notes (id, planet_id, text, source)
    VALUES (?, ?, ?, ?)
  `).run(noteId, planet.id, interpretation.content, 'capture')

  // Salva la capture
  const captureId = randomUUID()
  db.prepare(`
    INSERT INTO captures (id, raw_text, audio_transcript, source, planet_id, note_id,
      interpreted_type, interpreted_content)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(captureId, input.rawText, input.audioTranscript ?? null, input.source,
    planet.id, noteId, interpretation.type, interpretation.content)

  // Crea intent se serve
  if (interpretation.type === 'intent') {
    db.prepare(`
      INSERT INTO intents (id, planet_id, text, urgency, source_capture_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(randomUUID(), planet.id, interpretation.content,
      interpretation.urgency ?? 'indefinito', captureId)
  }

  // Aggiorna massa e controlla evoluzione
  incrementPlanetMass(planet.id)
  const updatedPlanet = { ...planet, mass: planet.mass + 1 }
  const evolvedPlanet = checkEvolution(updatedPlanet)
  const evolved = evolvedPlanet.stage !== planet.stage

  const capture = db.prepare('SELECT * FROM captures WHERE id = ?').get(captureId) as Capture
  return { capture, planet: evolvedPlanet, needsClarification: false, evolved }
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/capture.service.test.ts
git add api/src/services/capture.service.ts api/tests/capture.service.test.ts
git commit -m "feat: capture service - creates notes and intents on planets"
```

---

## Task 8: Surface Service

Identico alla v2 con `planet_id` al posto di `creature_id`.

- [ ] **Step 1: Implementazione**

```typescript
// api/src/services/surface.service.ts
import { randomUUID } from 'crypto'
import { getDb } from '../db/client.js'
import type { DailySurface, SurfaceSlot, SurfaceLayer } from '../types.js'

function today(): string { return new Date().toISOString().split('T')[0] }

export function getTodaySurface(): DailySurface | null {
  const row = getDb().prepare('SELECT * FROM daily_surfaces WHERE date = ?').get(today())
  if (!row) return null
  const r = row as Record<string, unknown>
  return { ...r, slots: JSON.parse(r.slots as string) } as DailySurface
}

export async function generateDailySurface(): Promise<DailySurface> {
  const existing = getTodaySurface()
  if (existing) return existing

  const db = getDb()
  const now = new Date().toISOString()
  const slots: SurfaceSlot[] = []

  const oggiIntents = db.prepare(`
    SELECT i.*, p.id as pid FROM intents i JOIN planets p ON i.planet_id = p.id
    WHERE i.status = 'open' AND i.urgency = 'oggi'
      AND (i.snooze_until IS NULL OR i.snooze_until < ?) AND p.confirmed = 1
    ORDER BY i.created_at ASC LIMIT 3
  `).all(now) as Array<{ id: string; text: string; pid: string }>

  for (const i of oggiIntents) {
    slots.push({ layer: 'oggi', planet_id: i.pid, type: 'intent',
      content: i.text, intent_id: i.id, reasoning: 'Intent urgente per oggi' })
  }

  const settimanaIntents = db.prepare(`
    SELECT i.*, p.id as pid FROM intents i JOIN planets p ON i.planet_id = p.id
    WHERE i.status = 'open' AND i.urgency = 'settimana'
      AND (i.snooze_until IS NULL OR i.snooze_until < ?) AND p.confirmed = 1
    ORDER BY i.created_at ASC LIMIT 3
  `).all(now) as Array<{ id: string; text: string; pid: string }>

  for (const i of settimanaIntents) {
    slots.push({ layer: 'settimana', planet_id: i.pid, type: 'intent',
      content: i.text, intent_id: i.id, reasoning: 'Da completare questa settimana' })
  }

  // Layer "mente": pianeti in deriva + intent indefiniti
  const menteItems = db.prepare(`
    SELECT i.*, p.id as pid, p.orbital_distance
    FROM intents i JOIN planets p ON i.planet_id = p.id
    WHERE i.status = 'open' AND (i.urgency = 'indefinito' OR p.orbital_distance > 0.5)
      AND (i.snooze_until IS NULL OR i.snooze_until < ?) AND p.confirmed = 1
    ORDER BY p.orbital_distance DESC LIMIT 3
  `).all(now) as Array<{ id: string; text: string; pid: string; orbital_distance: number }>

  for (const item of menteItems) {
    slots.push({
      layer: 'mente', planet_id: item.pid, type: 'intent',
      content: item.text, intent_id: item.id,
      reasoning: item.orbital_distance > 0.5 ? 'Questo pianeta è in deriva — tienilo a mente' : 'Intent senza scadenza',
    })
  }

  const hiddenCount = (db.prepare(`
    SELECT COUNT(*) as n FROM intents
    WHERE status = 'open' AND (snooze_until IS NULL OR snooze_until < ?)
  `).get(now) as { n: number }).n

  const surfaceId = randomUUID()
  const surface: DailySurface = { id: surfaceId, date: today(), slots, feedback: null, generated_at: now }
  db.prepare(`INSERT INTO daily_surfaces (id, date, slots, generated_at) VALUES (?, ?, ?, ?)`)
    .run(surfaceId, today(), JSON.stringify(slots), now)

  return { ...surface, _protectedCount: Math.max(0, hiddenCount - slots.length) }
}

export function snoozeIntent(intentId: string): void {
  const snoozeUntil = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
  getDb().prepare('UPDATE intents SET snooze_until = ? WHERE id = ?').run(snoozeUntil, intentId)
}

export function completeIntent(intentId: string): void {
  getDb().prepare(`UPDATE intents SET status = 'done', completed_at = datetime('now') WHERE id = ?`).run(intentId)
}

export function portaOggi(planetId: string): boolean {
  const db = getDb()
  const intent = db.prepare(`
    SELECT * FROM intents WHERE planet_id = ? AND status = 'open'
      AND (snooze_until IS NULL OR snooze_until < datetime('now'))
    ORDER BY CASE urgency WHEN 'oggi' THEN 0 WHEN 'settimana' THEN 1 ELSE 2 END, created_at ASC
    LIMIT 1
  `).get(planetId) as { id: string; text: string } | null
  if (!intent) return false

  const todayDate = today()
  let surface = db.prepare('SELECT * FROM daily_surfaces WHERE date = ?').get(todayDate) as { id: string; slots: string } | null
  if (!surface) {
    const sid = randomUUID()
    db.prepare(`INSERT INTO daily_surfaces (id, date, slots) VALUES (?, ?, '[]')`).run(sid, todayDate)
    surface = { id: sid, slots: '[]' }
  }

  const slots = JSON.parse(surface.slots)
  const filtered = slots.filter((s: SurfaceSlot) => !(s.planet_id === planetId && s.layer === 'oggi'))
  const newSlot: SurfaceSlot = { layer: 'oggi', planet_id: planetId, type: 'intent',
    content: intent.text, intent_id: intent.id, reasoning: 'Portato manualmente.', manual_override: true }
  const updated = [newSlot, ...filtered].slice(0, 9)

  db.prepare('UPDATE daily_surfaces SET slots = ? WHERE id = ?').run(JSON.stringify(updated), surface.id)
  db.prepare('INSERT INTO porta_oggi_history (id, planet_id) VALUES (?, ?)').run(randomUUID(), planetId)
  return true
}
```

- [ ] **Step 2: Commit**

```bash
git add api/src/services/surface.service.ts
git commit -m "feat: surface service v3 - planets instead of creatures"
```

---

## Task 9: Routes e Server

- [ ] **Step 1: Route planets**

```typescript
// api/src/routes/planets.ts
import type { FastifyInstance } from 'fastify'
import { getAllPlanets, getPlanetById, confirmPlanet } from '../services/planet.service.js'
import { portaOggi } from '../services/surface.service.js'
import { getDb } from '../db/client.js'

export async function planetsRoutes(app: FastifyInstance) {
  app.get('/planets', async (_req, reply) => reply.send(getAllPlanets()))
  app.get('/planets/proposed', async (_req, reply) => reply.send(getAllPlanets(false).filter(p => !p.confirmed)))
  app.get<{ Params: { id: string } }>('/planets/:id', async (req, reply) => {
    const p = getPlanetById(req.params.id)
    return p ? reply.send(p) : reply.status(404).send({ error: 'Not found' })
  })
  app.post<{ Params: { id: string } }>('/planets/:id/confirm', async (req, reply) => {
    confirmPlanet(req.params.id)
    return reply.send({ success: true })
  })
  app.post<{ Params: { id: string } }>('/planets/:id/porta-oggi', async (req, reply) => {
    const ok = portaOggi(req.params.id)
    return ok ? reply.send({ success: true }) : reply.status(422).send({ error: 'No intents available' })
  })
  app.get<{ Params: { id: string } }>('/planets/:id/notes', async (req, reply) => {
    const db = getDb()
    const notes = db.prepare('SELECT * FROM notes WHERE planet_id = ? ORDER BY created_at DESC LIMIT 50').all(req.params.id)
    return reply.send(notes)
  })
  app.get<{ Params: { id: string } }>('/planets/:id/intents', async (req, reply) => {
    const db = getDb()
    const intents = db.prepare(`SELECT * FROM intents WHERE planet_id = ? AND status = 'open' ORDER BY created_at DESC`).all(req.params.id)
    return reply.send(intents)
  })
  app.patch<{ Params: { id: string; intentId: string }; Body: { planet_id: string } }>(
    '/planets/:id/intents/:intentId/move', async (req, reply) => {
      getDb().prepare('UPDATE intents SET planet_id = ? WHERE id = ?').run(req.body.planet_id, req.params.intentId)
      return reply.send({ success: true })
    }
  )
}
```

- [ ] **Step 2: Route captures**

```typescript
// api/src/routes/captures.ts
import type { FastifyInstance } from 'fastify'
import { processCapture } from '../services/capture.service.js'
import type { CaptureSource } from '../types.js'

export async function capturesRoutes(app: FastifyInstance) {
  app.post<{ Body: { rawText: string; source?: CaptureSource; audioTranscript?: string } }>(
    '/captures', async (req, reply) => {
      const { rawText, source = 'text', audioTranscript } = req.body
      if (!rawText?.trim()) return reply.status(400).send({ error: 'rawText required' })
      const result = await processCapture({ rawText, source, audioTranscript })
      return reply.status(201).send(result)
    }
  )
}
```

- [ ] **Step 3: Route import**

```typescript
// api/src/routes/import.ts
import type { FastifyInstance } from 'fastify'
import {
  createImportSession, parseEnex, parseTxt, parseHtml,
  addParsedNotes, getImportSession, updateImportStatus,
} from '../services/import.service.js'
import { confirmPlanet } from '../services/planet.service.js'
import type { ImportSource } from '../types.js'

export async function importRoutes(app: FastifyInstance) {
  // Upload file e avvia import
  app.post<{ Body: { content: string; source: ImportSource; filename?: string } }>(
    '/import', async (req, reply) => {
      const { content, source } = req.body
      if (!content) return reply.status(400).send({ error: 'content required' })

      const session = createImportSession(source)

      try {
        let notes
        if (source === 'apple_notes_enex') notes = parseEnex(content)
        else if (source === 'html') notes = parseHtml(content)
        else notes = parseTxt(content)

        addParsedNotes(session.id, notes)
        updateImportStatus(session.id, 'parsing', { processed_notes: notes.length })

        return reply.status(202).send({
          session_id: session.id,
          total_notes: notes.length,
          message: 'Import avviato. Il motore semantico analizzerà le note in background.',
        })
      } catch (err) {
        updateImportStatus(session.id, 'error', { error_message: String(err) })
        return reply.status(422).send({ error: String(err) })
      }
    }
  )

  // Stato della sessione di import
  app.get<{ Params: { id: string } }>('/import/:id', async (req, reply) => {
    const session = getImportSession(req.params.id)
    return session ? reply.send(session) : reply.status(404).send({ error: 'Session not found' })
  })

  // Conferma pianeti proposti dopo il clustering
  app.post<{ Params: { id: string }; Body: { confirmed_planet_ids: string[]; rejected_planet_ids: string[] } }>(
    '/import/:id/confirm', async (req, reply) => {
      const { confirmed_planet_ids, rejected_planet_ids } = req.body
      for (const pid of confirmed_planet_ids) confirmPlanet(pid)
      updateImportStatus(req.params.id, 'done', { planets_created: confirmed_planet_ids.length })
      return reply.send({ success: true, confirmed: confirmed_planet_ids.length })
    }
  )
}
```

- [ ] **Step 4: Route surface**

```typescript
// api/src/routes/surface.ts
import type { FastifyInstance } from 'fastify'
import { getTodaySurface, generateDailySurface, snoozeIntent, completeIntent } from '../services/surface.service.js'

export async function surfaceRoutes(app: FastifyInstance) {
  app.get('/surface/today', async (_req, reply) => {
    const surface = getTodaySurface() ?? await generateDailySurface()
    return reply.send(surface)
  })
  app.post('/surface/generate', async (_req, reply) => reply.send(await generateDailySurface()))
  app.post<{ Params: { id: string } }>('/surface/intents/:id/snooze', async (req, reply) => {
    snoozeIntent(req.params.id)
    return reply.send({ success: true })
  })
  app.post<{ Params: { id: string } }>('/surface/intents/:id/complete', async (req, reply) => {
    completeIntent(req.params.id)
    return reply.send({ success: true })
  })
  app.post<{ Params: { surfaceId: string }; Body: { feedback: string } }>(
    '/surface/:surfaceId/feedback', async (req, reply) => {
      getDb().prepare('UPDATE daily_surfaces SET feedback = ? WHERE id = ?').run(req.body.feedback, req.params.surfaceId)
      return reply.send({ success: true })
    }
  )
}
import { getDb } from '../db/client.js'
```

- [ ] **Step 5: Server**

```typescript
// api/src/server.ts
import Fastify from 'fastify'
import cors from '@fastify/cors'
import 'dotenv/config'
import { initDb } from './db/client.js'
import { config } from './config.js'
import { capturesRoutes } from './routes/captures.js'
import { planetsRoutes } from './routes/planets.js'
import { surfaceRoutes } from './routes/surface.js'
import { importRoutes } from './routes/import.js'

const app = Fastify({ logger: true })
await app.register(cors, { origin: true })
await app.register(capturesRoutes)
await app.register(planetsRoutes)
await app.register(surfaceRoutes)
await app.register(importRoutes)
app.get('/health', async () => ({ status: 'ok', version: '0.1.0' }))

initDb(config.db.path)

try {
  await app.listen({ port: config.port, host: '0.0.0.0' })
  console.log(`MIRROR API on port ${config.port}`)
} catch (err) {
  app.log.error(err)
  process.exit(1)
}
```

- [ ] **Step 6: Commit**

```bash
git add api/src/routes api/src/server.ts
git commit -m "feat: routes v3 - planets, captures, import, surface"
```

---

## Task 10: Test integrazione E2E

```typescript
// api/tests/integration.test.ts
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import { initDb, closeDb } from '../src/db/client.js'
import { capturesRoutes } from '../src/routes/captures.js'
import { planetsRoutes } from '../src/routes/planets.js'
import { surfaceRoutes } from '../src/routes/surface.js'
import { importRoutes } from '../src/routes/import.js'
import * as agent from '../src/agents/interpretation.agent.js'

vi.mock('../src/agents/interpretation.agent.js')

describe('MIRROR v3 Integration', () => {
  let app: ReturnType<typeof Fastify>

  beforeAll(async () => {
    initDb(':memory:')
    app = Fastify()
    await app.register(cors, { origin: true })
    await app.register(capturesRoutes)
    await app.register(planetsRoutes)
    await app.register(surfaceRoutes)
    await app.register(importRoutes)
    await app.ready()
  })

  afterAll(async () => { await app.close(); closeDb() })

  it('capture → planet → surface loop', async () => {
    vi.mocked(agent.interpretCapture).mockResolvedValue({
      type: 'intent', content: 'Chiamare il dentista',
      urgency: 'oggi', planet_hint: 'salute', needs_clarification: false,
    })

    const captureRes = await app.inject({ method: 'POST', url: '/captures',
      body: { rawText: 'devo chiamare il dentista', source: 'text' } })
    expect(captureRes.statusCode).toBe(201)

    const planetsRes = await app.inject({ method: 'GET', url: '/planets' })
    expect(planetsRes.json().length).toBeGreaterThan(0)

    const surfaceRes = await app.inject({ method: 'GET', url: '/surface/today' })
    expect(surfaceRes.statusCode).toBe(200)
    expect(surfaceRes.json().slots.length).toBeLessThanOrEqual(9)
  })

  it('import notes → proposed planets', async () => {
    const enex = `<?xml version="1.0"?>
<en-export>
  <note><title>Progetto lavoro</title>
  <content><![CDATA[<?xml version="1.0"?><en-note><p>Roadmap Q3</p></en-note>]]></content>
  <created>20240315T143022Z</created></note>
</en-export>`

    const importRes = await app.inject({ method: 'POST', url: '/import',
      body: { content: enex, source: 'apple_notes_enex' } })
    expect(importRes.statusCode).toBe(202)
    expect(importRes.json().total_notes).toBe(1)
  })
})
```

- [ ] **Step finale**

```bash
npx vitest run
cp .env.example .env
npm run dev
curl http://localhost:3001/health
git add api/tests/integration.test.ts
git commit -m "test: v3 integration - capture, planets, import"
```
