# MIRROR v3 — Piano 4: Motore Semantico

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use `- [ ]` syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Prerequisito:** Piano 1 v3 completato. Piano 2 consigliato (per genome agent).

**Goal:** Implementare il Motore Semantico — il cuore differenziante di MIRROR v3. Non è un classificatore passivo ma un ragionatore continuo composto da tre sotto-sistemi:
- **Aggregatore Continuo** — rielabora l'intero corpus periodicamente, riassegna note, detecta cluster
- **Gestore Pianeti** — ciclo di vita completo: crea, fonde, divide, archivia pianeti automaticamente
- **Ragionatore Contestuale** — genera insight: connessioni sorprendenti, pattern temporali, idee abbandonate

Più: **Etere** (ricerca semantica), **Energy Pattern**, **Saturazione** — identici alla v2 con rinomina `creature` → `planet`.

---

## Struttura File

```
api/
├── src/
│   ├── agents/
│   │   ├── embedding.agent.ts          (Piano 4 v2 — invariato)
│   │   ├── clustering.agent.ts         ← NUOVO: LLM clustering corpus
│   │   └── reasoning.agent.ts          ← NUOVO: LLM insight generation
│   ├── services/
│   │   ├── semantic-engine.service.ts  ← NUOVO: orchestratore motore
│   │   ├── aggregator.service.ts       ← NUOVO: Aggregatore Continuo
│   │   ├── planet-manager.service.ts   ← NUOVO: Gestore Pianeti
│   │   ├── reasoning.service.ts        ← NUOVO: Ragionatore Contestuale
│   │   ├── etere.service.ts            (Piano 4 v2 — rinomina planet)
│   │   ├── energy.service.ts           (Piano 4 v2 — rinomina planet)
│   │   └── saturation.service.ts       (Piano 4 v2 — rinomina planet)
│   ├── routes/
│   │   ├── etere.ts                    (Piano 4 v2 — invariato)
│   │   ├── energy.ts                   (Piano 4 v2 — invariato)
│   │   └── semantic-engine.ts          ← NUOVO: stato e trigger motore
│   └── db/migrations/
│       └── 003_semantic_engine.sql     ← NUOVO
└── tests/
    ├── embedding.agent.test.ts         (Piano 4 v2 — invariato)
    ├── clustering.agent.test.ts        ← NUOVO
    ├── reasoning.agent.test.ts         ← NUOVO
    ├── aggregator.service.test.ts      ← NUOVO
    ├── planet-manager.service.test.ts  ← NUOVO
    └── piano4.integration.test.ts      ← NUOVO
```

---

## Task 1: Migrazione DB e tipi

- [ ] **Step 1: Migrazione**

```sql
-- api/src/db/migrations/003_semantic_engine.sql

-- Embeddings sulle note
ALTER TABLE notes ADD COLUMN IF NOT EXISTS embedding TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS etere_indexed INTEGER NOT NULL DEFAULT 0;

-- Stato saturazione sui pianeti
ALTER TABLE planets ADD COLUMN IF NOT EXISTS saturation_score REAL NOT NULL DEFAULT 0;
ALTER TABLE planets ADD COLUMN IF NOT EXISTS saturation_detected_at TEXT;
ALTER TABLE planets ADD COLUMN IF NOT EXISTS saturation_cleared_at TEXT;

-- Insight generati dal Ragionatore Contestuale
CREATE TABLE IF NOT EXISTS insights (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,              -- 'connection'|'pattern'|'contradiction'|'abandoned'|'emerging'
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  planet_ids TEXT NOT NULL DEFAULT '[]',  -- JSON: planet IDs coinvolti
  seen INTEGER NOT NULL DEFAULT 0,
  surface_layer TEXT,              -- 'mente' se deve comparire in Daily Surface
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Proposte di fusione pianeti
CREATE TABLE IF NOT EXISTS planet_merge_proposals (
  id TEXT PRIMARY KEY,
  planet_a_id TEXT NOT NULL REFERENCES planets(id),
  planet_b_id TEXT NOT NULL REFERENCES planets(id),
  similarity_score REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending'|'accepted'|'rejected'
  proposed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Proposte di divisione pianeti
CREATE TABLE IF NOT EXISTS planet_split_proposals (
  id TEXT PRIMARY KEY,
  planet_id TEXT NOT NULL REFERENCES planets(id),
  cluster_a TEXT NOT NULL,    -- JSON: { name, note_ids[], theme }
  cluster_b TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  proposed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Energy events (rinomina da creature a planet)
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

-- Porta oggi history
CREATE TABLE IF NOT EXISTS porta_oggi_history (
  id TEXT PRIMARY KEY,
  planet_id TEXT NOT NULL REFERENCES planets(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indici
CREATE INDEX IF NOT EXISTS idx_notes_etere ON notes(etere_indexed);
CREATE INDEX IF NOT EXISTS idx_insights_seen ON insights(seen);
CREATE INDEX IF NOT EXISTS idx_insights_surface ON insights(surface_layer);
CREATE INDEX IF NOT EXISTS idx_energy_events_planet ON energy_events(planet_id);
CREATE INDEX IF NOT EXISTS idx_merge_proposals_status ON planet_merge_proposals(status);
```

- [ ] **Step 2: Aggiorna initDb per migrazione 003**

```typescript
// In api/src/db/client.ts, dopo 002:
try {
  const schema003 = readFileSync(join(__dirname, 'migrations/003_semantic_engine.sql'), 'utf-8')
  db.exec(schema003)
} catch { /* colonne già esistenti */ }
```

- [ ] **Step 3: Aggiungi tipi**

```typescript
// Aggiungi a api/src/types.ts

export type InsightType = 'connection' | 'pattern' | 'contradiction' | 'abandoned' | 'emerging'

export interface Insight {
  id: string
  type: InsightType
  title: string
  body: string
  planet_ids: string[]
  seen: boolean
  surface_layer: string | null
  created_at: string
}

export interface PlanetMergeProposal {
  id: string
  planet_a_id: string
  planet_b_id: string
  similarity_score: number
  status: 'pending' | 'accepted' | 'rejected'
  proposed_at: string
}

export interface PlanetSplitProposal {
  id: string
  planet_id: string
  cluster_a: { name: string; note_ids: string[]; theme: string }
  cluster_b: { name: string; note_ids: string[]; theme: string }
  status: 'pending' | 'accepted' | 'rejected'
  proposed_at: string
}

export interface ClusterResult {
  cluster_id: string
  theme: string
  note_ids: string[]
  representative_notes: string[]
  coherence_score: number
}

export interface SemanticEngineStatus {
  last_aggregation_at: string | null
  pending_note_count: number
  last_insight_at: string | null
  is_running: boolean
}
```

- [ ] **Step 4: Commit**

```bash
git add api/src/db/migrations/003_semantic_engine.sql api/src/types.ts
git commit -m "feat: semantic engine DB migration and types"
```

---

## Task 2: Embedding Agent

Identico al Piano 4 v2 — copia senza modifiche.

- [ ] **Step 1: Copia da Piano 4 v2**

```typescript
// api/src/agents/embedding.agent.ts
// Copia identica dal Piano 4 v2 — invariata
// Funzioni: generateEmbedding(), cosineSimilarity(), topKSimilar()
```

- [ ] **Step 2: Test**

```typescript
// api/tests/embedding.agent.test.ts
// Copia identica dal Piano 4 v2
```

- [ ] **Step 3: Commit**

```bash
npx vitest run tests/embedding.agent.test.ts
git add api/src/agents/embedding.agent.ts api/tests/embedding.agent.test.ts
git commit -m "feat: embedding agent"
```

---

## Task 3: Clustering Agent

Nuovo rispetto alla v2. Prende un corpus di note e identifica cluster semantici.

- [ ] **Step 1: Test**

```typescript
// api/tests/clustering.agent.test.ts
import { describe, it, expect, vi } from 'vitest'
import { clusterNotes, detectMergeCandidate, detectSplitCandidate } from '../src/agents/clustering.agent.js'

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: { completions: { create: vi.fn() } }
  }))
}))

const mockClusters = [
  { cluster_id: 'c1', theme: 'produttività lavoro', note_ids: ['n1','n2','n3'], representative_notes: ['nota lavoro'], coherence_score: 0.85 },
  { cluster_id: 'c2', theme: 'musica sperimentale', note_ids: ['n4','n5'], representative_notes: ['nota musica'], coherence_score: 0.78 },
]

describe('ClusteringAgent', () => {
  it('clusters notes into thematic groups', async () => {
    const OpenAI = (await import('openai')).default
    const mock = new OpenAI()
    vi.mocked(mock.chat.completions.create).mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ clusters: mockClusters }) } }]
    } as any)

    const notes = [
      { id: 'n1', text: 'riunione con il team domani mattina' },
      { id: 'n2', text: 'completare il report Q3' },
      { id: 'n3', text: 'agenda settimanale lavoro' },
      { id: 'n4', text: 'esperimenti con sintetizzatore modulare' },
      { id: 'n5', text: 'idee per la composizione ambient' },
    ]

    const clusters = await clusterNotes(notes)
    expect(clusters.length).toBeGreaterThan(0)
    expect(clusters[0].theme).toBeDefined()
    expect(clusters[0].note_ids.length).toBeGreaterThan(0)
  })

  it('detects merge candidate when planets are semantically close', async () => {
    const OpenAI = (await import('openai')).default
    const mock = new OpenAI()
    vi.mocked(mock.chat.completions.create).mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ should_merge: true, reason: 'Stesso tema', similarity: 0.82 }) } }]
    } as any)

    const result = await detectMergeCandidate(
      { id: 'p1', name: 'Creatività', notes: ['idea artistica', 'progetto creativo'] },
      { id: 'p2', name: 'Arte', notes: ['dipinto nuovo', 'installazione artistica'] }
    )
    expect(result.should_merge).toBe(true)
    expect(result.similarity).toBeGreaterThan(0.7)
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/agents/clustering.agent.ts
import OpenAI from 'openai'
import { config } from '../config.js'
import type { ClusterResult } from '../types.js'

const client = new OpenAI({ apiKey: config.opencode.apiKey, baseURL: config.opencode.baseUrl })

const CLUSTER_PROMPT = `Sei un analista cognitivo. Analizzi un corpus di note e identifichi i temi emergenti.

Rispondi SOLO con JSON:
{
  "clusters": [
    {
      "cluster_id": "c1",
      "theme": "descrizione tema in 3-5 parole",
      "note_ids": ["id1", "id2", ...],
      "representative_notes": ["nota più rappresentativa del cluster"],
      "coherence_score": 0.0-1.0
    }
  ]
}

Regole:
- Ogni cluster deve avere almeno 3 note
- Un cluster deve avere coherence_score > 0.6 per essere valido
- Le note non assegnabili a nessun cluster vanno in un cluster "generico"
- Max 8 cluster per corpus
- I temi devono essere concreti, non astratti (es. "produttività lavoro" non "cose da fare")`

const MERGE_PROMPT = `Sei un analista cognitivo. Valuta se due pianeti cognitivi dovrebbero essere fusi.

Rispondi SOLO con JSON:
{
  "should_merge": boolean,
  "reason": "spiegazione breve",
  "similarity": 0.0-1.0
}

Considera la fusione se:
- I temi si sovrappongono sostanzialmente (>80%)
- Le note dei due pianeti potrebbero coesistere senza confusione
- Il corpus risultante avrebbe coerenza semantica alta`

const SPLIT_PROMPT = `Sei un analista cognitivo. Valuta se un pianeta cognitivo dovrebbe essere diviso in due.

Rispondi SOLO con JSON:
{
  "should_split": boolean,
  "reason": "spiegazione breve",
  "cluster_a": { "name": "nome cluster A", "theme": "tema", "note_ids": [] },
  "cluster_b": { "name": "nome cluster B", "theme": "tema", "note_ids": [] }
}

Considera la divisione se:
- Il pianeta ha due sotto-temi chiaramente distinti
- Le note si dividono naturalmente in due gruppi coerenti
- Ogni gruppo avrebbe almeno 5 note`

interface NoteForClustering { id: string; text: string }

export async function clusterNotes(notes: NoteForClustering[]): Promise<ClusterResult[]> {
  if (notes.length < 3) return []

  // Costruisce il corpus per il LLM (tronca per non superare il context)
  const corpus = notes.slice(0, 200).map(n => `[${n.id}] ${n.text.slice(0, 200)}`).join('\n')

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: 'system', content: CLUSTER_PROMPT },
      { role: 'user', content: `Note da analizzare:\n${corpus}` },
    ],
    temperature: 0.3,
    max_tokens: 2000,
  })

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content ?? '{}')
    return (parsed.clusters ?? []).filter((c: ClusterResult) => c.coherence_score > 0.5)
  } catch {
    return []
  }
}

export async function detectMergeCandidate(
  planetA: { id: string; name: string; notes: string[] },
  planetB: { id: string; name: string; notes: string[] }
): Promise<{ should_merge: boolean; reason: string; similarity: number }> {
  const sampleA = planetA.notes.slice(0, 10).join('\n')
  const sampleB = planetB.notes.slice(0, 10).join('\n')

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: 'system', content: MERGE_PROMPT },
      { role: 'user', content: `Pianeta A: "${planetA.name}"\nNote campione:\n${sampleA}\n\nPianeta B: "${planetB.name}"\nNote campione:\n${sampleB}` },
    ],
    temperature: 0.2,
    max_tokens: 300,
  })

  try {
    return JSON.parse(response.choices[0]?.message?.content ?? '{}')
  } catch {
    return { should_merge: false, reason: 'Errore analisi', similarity: 0 }
  }
}

export async function detectSplitCandidate(
  planet: { id: string; name: string; notes: Array<{ id: string; text: string }> }
): Promise<{ should_split: boolean; reason: string; cluster_a?: { name: string; theme: string; note_ids: string[] }; cluster_b?: { name: string; theme: string; note_ids: string[] } }> {
  if (planet.notes.length < 10) return { should_split: false, reason: 'Troppe poche note' }

  const corpus = planet.notes.map(n => `[${n.id}] ${n.text.slice(0, 150)}`).join('\n')

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: 'system', content: SPLIT_PROMPT },
      { role: 'user', content: `Pianeta: "${planet.name}"\nNote:\n${corpus}` },
    ],
    temperature: 0.3,
    max_tokens: 800,
  })

  try {
    return JSON.parse(response.choices[0]?.message?.content ?? '{}')
  } catch {
    return { should_split: false, reason: 'Errore analisi' }
  }
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/clustering.agent.test.ts
git add api/src/agents/clustering.agent.ts api/tests/clustering.agent.test.ts
git commit -m "feat: clustering agent - corpus analysis and merge/split detection"
```

---

## Task 4: Reasoning Agent

- [ ] **Step 1: Test**

```typescript
// api/tests/reasoning.agent.test.ts
import { describe, it, expect, vi } from 'vitest'
import { generateInsights } from '../src/agents/reasoning.agent.js'

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: { completions: { create: vi.fn() } }
  }))
}))

describe('ReasoningAgent', () => {
  it('generates insights from cognitive model', async () => {
    const OpenAI = (await import('openai')).default
    const mock = new OpenAI()
    vi.mocked(mock.chat.completions.create).mockResolvedValueOnce({
      choices: [{
        message: {
          content: JSON.stringify({
            insights: [
              { type: 'connection', title: 'Connessione stoicismo-lavoro', body: 'Hai scritto di filosofia stoica e resilienza lavorativa — stessa idea.' },
              { type: 'abandoned', title: 'Progetto abbandonato', body: 'Hai scritto di questo progetto 6 mesi fa con molta energia. Non ne hai più scritto.' },
            ]
          })
        }
      }]
    } as any)

    const model = {
      planets: [{ id: 'p1', name: 'Filosofia', note_count: 12 }, { id: 'p2', name: 'Lavoro', note_count: 34 }],
      recent_notes: ['nota su stoicismo', 'nota su resilienza lavoro'],
      total_notes: 46,
    }
    const insights = await generateInsights(model)
    expect(insights.length).toBeGreaterThan(0)
    expect(insights[0].type).toBeDefined()
    expect(insights[0].body).toBeDefined()
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/agents/reasoning.agent.ts
import OpenAI from 'openai'
import { config } from '../config.js'
import type { Insight, InsightType } from '../types.js'
import { randomUUID } from 'crypto'

const client = new OpenAI({ apiKey: config.opencode.apiKey, baseURL: config.opencode.baseUrl })

const REASONING_PROMPT = `Sei un osservatore cognitivo. Hai accesso al modello mentale di un utente con ADHD.
Il tuo compito è trovare pattern, connessioni sorprendenti e insight che l'utente non vede da solo.

Rispondi SOLO con JSON:
{
  "insights": [
    {
      "type": "connection|pattern|contradiction|abandoned|emerging",
      "title": "titolo breve (max 8 parole)",
      "body": "descrizione in 1-2 frasi, in seconda persona (tu), diretta e specifica",
      "planet_ids": ["id_pianeta_coinvolto"]
    }
  ]
}

Tipi di insight:
- connection: due note/pianeti parlano la stessa idea da angolazioni diverse
- pattern: comportamento ricorrente nel tempo (es. ogni volta che scrivi X, poi succede Y)
- contradiction: due note si contraddicono
- abandoned: idea con molta energia iniziale, poi abbandonata
- emerging: tema che appare spesso ma non ha ancora un pianeta dedicato

Regole:
- Max 5 insight per sessione
- Solo insight specifici e verificabili dal corpus — niente di generico
- Il tono deve essere quello di un amico che ti conosce bene, non di un assistente
- Non generare insight ovvi — solo quelli che sorprenderebbero l'utente`

interface CognitiveSummary {
  planets: Array<{ id: string; name: string; note_count: number; sample_notes?: string[] }>
  recent_notes: string[]
  total_notes: number
  date_range?: { from: string; to: string }
}

export async function generateInsights(model: CognitiveSummary): Promise<Omit<Insight, 'id' | 'seen' | 'created_at'>[]> {
  const summary = `
Sistema cognitivo dell'utente:
- ${model.total_notes} note totali in ${model.planets.length} pianeti
- Pianeti: ${model.planets.map(p => `${p.name} (${p.note_count} note)`).join(', ')}
- Note recenti (ultime 48h): ${model.recent_notes.slice(0, 20).join(' | ')}
${model.date_range ? `- Periodo analizzato: dal ${model.date_range.from} al ${model.date_range.to}` : ''}

Note campione per pianeta:
${model.planets.map(p => `[${p.id}] ${p.name}: ${(p.sample_notes ?? []).slice(0, 3).join(' / ')}`).join('\n')}
`

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: 'system', content: REASONING_PROMPT },
      { role: 'user', content: summary },
    ],
    temperature: 0.6,
    max_tokens: 1000,
  })

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content ?? '{}')
    return (parsed.insights ?? []).map((i: Omit<Insight, 'id' | 'seen' | 'created_at'>) => ({
      type: i.type as InsightType,
      title: i.title,
      body: i.body,
      planet_ids: i.planet_ids ?? [],
      surface_layer: 'mente', // Gli insight vanno nel layer "Tenere a mente"
    }))
  } catch {
    return []
  }
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/reasoning.agent.test.ts
git add api/src/agents/reasoning.agent.ts api/tests/reasoning.agent.test.ts
git commit -m "feat: reasoning agent - cognitive insights generation"
```

---

## Task 5: Etere Service (rinomina da v2)

Identico al Piano 4 v2 — unica differenza: `creature_id` → `planet_id`.

- [ ] **Step 1: Copia e rinomina**

```typescript
// api/src/services/etere.service.ts
// Copia da Piano 4 v2 con queste sostituzioni:
// creature_id → planet_id
// creatures → planets
// creature → planet
// Tutto il resto è identico: generateEmbedding, topKSimilar, indexCapture, searchEtere
```

Nota: `indexCapture` ora deve indicizzare sia le `captures` che le `notes`.
Aggiunge la funzione `indexNote`:

```typescript
export async function indexNote(noteId: string): Promise<void> {
  const db = getDb()
  const note = db.prepare('SELECT text, etere_indexed FROM notes WHERE id = ?')
    .get(noteId) as { text: string; etere_indexed: number } | null
  if (!note || note.etere_indexed) return
  const embedding = await generateEmbedding(note.text)
  db.prepare('UPDATE notes SET embedding = ?, etere_indexed = 1 WHERE id = ?')
    .run(JSON.stringify(embedding.values), noteId)
}

export async function indexPendingNotes(batchSize = 50): Promise<number> {
  const db = getDb()
  const pending = db.prepare(
    `SELECT id FROM notes WHERE etere_indexed = 0 AND text != '' LIMIT ?`
  ).all(batchSize) as { id: string }[]
  let indexed = 0
  for (const { id } of pending) {
    try { await indexNote(id); indexed++; await new Promise(r => setTimeout(r, 100)) }
    catch (err) { console.error(`[Etere] Failed note ${id}:`, err) }
  }
  return indexed
}
```

La ricerca semantica ora cerca sia in `notes` che in `captures`:

```typescript
export async function searchEtere(query: string, options: SearchOptions = {}): Promise<EtereSearchResult[]> {
  const db = getDb()
  const { limit = 10, minSimilarity = 0.3, planetId } = options
  const queryEmbedding = await generateEmbedding(query)

  // Cerca nelle note (import + capture)
  let sql = `
    SELECT n.id, n.text as raw_text, n.source, n.planet_id, n.embedding, n.created_at,
           p.name as planet_name
    FROM notes n JOIN planets p ON n.planet_id = p.id
    WHERE n.etere_indexed = 1 AND n.embedding IS NOT NULL
  `
  const params: string[] = []
  if (planetId) { sql += ' AND n.planet_id = ?'; params.push(planetId) }

  const rows = db.prepare(sql).all(...params) as Array<{
    id: string; raw_text: string; source: string; planet_id: string; planet_name: string; embedding: string; created_at: string
  }>

  const candidates = rows.map(r => ({ ...r, embedding: JSON.parse(r.embedding) as number[] }))
  const ranked = topKSimilar(queryEmbedding.values, candidates, limit, minSimilarity)

  return ranked.map(r => ({
    capture_id: r.id, planet_id: r.planet_id, planet_name: r.planet_name,
    content: r.raw_text, source: r.source, similarity: r.similarity, created_at: r.created_at,
  }))
}
```

- [ ] **Step 2: Commit**

```bash
git add api/src/services/etere.service.ts
git commit -m "feat: etere service v3 - indexes notes and captures"
```

---

## Task 6: Aggregator Service — Aggregatore Continuo

- [ ] **Step 1: Test**

```typescript
// api/tests/aggregator.service.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { initDb, getDb, closeDb } from '../src/db/client.js'
import { runAggregation, getPendingNoteCount } from '../src/services/aggregator.service.js'
import { randomUUID } from 'crypto'

vi.mock('../src/agents/embedding.agent.js', () => ({
  generateEmbedding: vi.fn().mockResolvedValue({ values: Array(1536).fill(0.1), model: 'test', dimensions: 1536 }),
  cosineSimilarity: vi.fn().mockReturnValue(0.8),
  topKSimilar: vi.fn().mockImplementation((q, candidates, k) => candidates.slice(0, k).map(c => ({ ...c, similarity: 0.8 }))),
}))

vi.mock('../src/agents/clustering.agent.js', () => ({
  clusterNotes: vi.fn().mockResolvedValue([
    { cluster_id: 'c1', theme: 'lavoro', note_ids: [], representative_notes: ['test'], coherence_score: 0.8 }
  ]),
  detectMergeCandidate: vi.fn().mockResolvedValue({ should_merge: false, reason: 'ok', similarity: 0.3 }),
}))

describe('AggregatorService', () => {
  beforeEach(() => initDb(':memory:'))
  afterEach(() => closeDb())

  it('counts pending (unindexed) notes', () => {
    const db = getDb()
    const planetId = randomUUID()
    db.prepare('INSERT INTO planets (id, name) VALUES (?, ?)').run(planetId, 'Test')
    db.prepare('INSERT INTO notes (id, planet_id, text, source) VALUES (?, ?, ?, ?)').run(randomUUID(), planetId, 'nota non indicizzata', 'capture')
    expect(getPendingNoteCount()).toBeGreaterThan(0)
  })

  it('runs aggregation without errors', async () => {
    const db = getDb()
    const pid = randomUUID()
    db.prepare('INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)').run(pid, 'Test')
    for (let i = 0; i < 5; i++) {
      db.prepare('INSERT INTO notes (id, planet_id, text, source) VALUES (?, ?, ?, ?)').run(randomUUID(), pid, `nota ${i}`, 'capture')
    }
    await expect(runAggregation()).resolves.not.toThrow()
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/services/aggregator.service.ts
import { getDb } from '../db/client.js'
import { generateEmbedding, cosineSimilarity } from '../agents/embedding.agent.js'
import { clusterNotes, detectMergeCandidate } from '../agents/clustering.agent.js'
import { randomUUID } from 'crypto'

const INTER_PLANET_SIMILARITY_THRESHOLD = 0.75 // Sopra questa → proponi fusione

export function getPendingNoteCount(): number {
  return (getDb().prepare('SELECT COUNT(*) as n FROM notes WHERE etere_indexed = 0').get() as { n: number }).n
}

export async function runAggregation(): Promise<void> {
  const db = getDb()
  console.log('[Aggregator] Starting...')

  // 1. Indicizza note non ancora vettorializzate
  const pending = db.prepare('SELECT id, text FROM notes WHERE etere_indexed = 0 LIMIT 100')
    .all() as { id: string; text: string }[]

  for (const note of pending) {
    try {
      const emb = await generateEmbedding(note.text)
      db.prepare('UPDATE notes SET embedding = ?, etere_indexed = 1 WHERE id = ?')
        .run(JSON.stringify(emb.values), note.id)
      await new Promise(r => setTimeout(r, 80)) // rate limiting
    } catch (err) {
      console.error(`[Aggregator] Failed to embed note ${note.id}:`, err)
    }
  }

  // 2. Per ogni pianeta con abbastanza note, runa il clustering
  const planets = db.prepare('SELECT id, name FROM planets WHERE confirmed = 1')
    .all() as { id: string; name: string }[]

  for (const planet of planets) {
    const notes = db.prepare('SELECT id, text FROM notes WHERE planet_id = ?')
      .all(planet.id) as { id: string; text: string }[]

    if (notes.length < 5) continue

    try {
      const clusters = await clusterNotes(notes)
      // Se ci sono 2+ cluster distinti con alta coerenza → proponi split
      const highCoherenceClusters = clusters.filter(c => c.coherence_score > 0.75)
      if (highCoherenceClusters.length >= 2 && notes.length >= 15) {
        const existing = db.prepare('SELECT id FROM planet_split_proposals WHERE planet_id = ? AND status = \'pending\'').get(planet.id)
        if (!existing) {
          db.prepare(`
            INSERT INTO planet_split_proposals (id, planet_id, cluster_a, cluster_b, status)
            VALUES (?, ?, ?, ?, 'pending')
          `).run(
            randomUUID(), planet.id,
            JSON.stringify({ name: highCoherenceClusters[0].theme, note_ids: highCoherenceClusters[0].note_ids, theme: highCoherenceClusters[0].theme }),
            JSON.stringify({ name: highCoherenceClusters[1].theme, note_ids: highCoherenceClusters[1].note_ids, theme: highCoherenceClusters[1].theme })
          )
          console.log(`[Aggregator] Split proposal created for planet ${planet.name}`)
        }
      }
    } catch (err) {
      console.error(`[Aggregator] Clustering failed for ${planet.name}:`, err)
    }
  }

  // 3. Controlla coppie di pianeti per potenziale fusione
  if (planets.length >= 2) {
    for (let i = 0; i < planets.length - 1; i++) {
      for (let j = i + 1; j < planets.length; j++) {
        const existing = db.prepare(`
          SELECT id FROM planet_merge_proposals
          WHERE (planet_a_id = ? AND planet_b_id = ?) OR (planet_a_id = ? AND planet_b_id = ?)
          AND status = 'pending'
        `).get(planets[i].id, planets[j].id, planets[j].id, planets[i].id)
        if (existing) continue

        // Recupera note campione
        const notesA = db.prepare('SELECT text FROM notes WHERE planet_id = ? LIMIT 10').all(planets[i].id) as { text: string }[]
        const notesB = db.prepare('SELECT text FROM notes WHERE planet_id = ? LIMIT 10').all(planets[j].id) as { text: string }[]
        if (notesA.length < 3 || notesB.length < 3) continue

        try {
          const result = await detectMergeCandidate(
            { id: planets[i].id, name: planets[i].name, notes: notesA.map(n => n.text) },
            { id: planets[j].id, name: planets[j].name, notes: notesB.map(n => n.text) }
          )
          if (result.should_merge && result.similarity >= INTER_PLANET_SIMILARITY_THRESHOLD) {
            db.prepare(`INSERT INTO planet_merge_proposals (id, planet_a_id, planet_b_id, similarity_score) VALUES (?, ?, ?, ?)`)
              .run(randomUUID(), planets[i].id, planets[j].id, result.similarity)
            console.log(`[Aggregator] Merge proposal: ${planets[i].name} + ${planets[j].name} (${Math.round(result.similarity * 100)}%)`)
          }
          await new Promise(r => setTimeout(r, 200))
        } catch (err) {
          console.error(`[Aggregator] Merge check failed:`, err)
        }
      }
    }
  }

  // 4. Aggiorna stato motore
  db.prepare('UPDATE semantic_engine_state SET last_aggregation_at = datetime(\'now\'), pending_note_count = 0 WHERE id = 1').run()
  console.log('[Aggregator] Done.')
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/aggregator.service.test.ts
git add api/src/services/aggregator.service.ts api/tests/aggregator.service.test.ts
git commit -m "feat: aggregator service - continuous corpus analysis"
```

---

## Task 7: Planet Manager Service

- [ ] **Step 1: Test**

```typescript
// api/tests/planet-manager.service.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { initDb, getDb, closeDb } from '../src/db/client.js'
import { getMergeProposals, acceptMerge, getSplitProposals } from '../src/services/planet-manager.service.js'
import { randomUUID } from 'crypto'

describe('PlanetManagerService', () => {
  beforeEach(() => initDb(':memory:'))
  afterEach(() => closeDb())

  it('returns pending merge proposals', () => {
    const db = getDb()
    const p1 = randomUUID(); const p2 = randomUUID()
    db.prepare('INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)').run(p1, 'A')
    db.prepare('INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)').run(p2, 'B')
    db.prepare('INSERT INTO planet_merge_proposals (id, planet_a_id, planet_b_id, similarity_score) VALUES (?, ?, ?, ?)').run(randomUUID(), p1, p2, 0.85)
    const proposals = getMergeProposals()
    expect(proposals).toHaveLength(1)
    expect(proposals[0].similarity_score).toBe(0.85)
  })

  it('merges two planets on accept', () => {
    const db = getDb()
    const p1 = randomUUID(); const p2 = randomUUID(); const propId = randomUUID()
    db.prepare('INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)').run(p1, 'PlanetA')
    db.prepare('INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)').run(p2, 'PlanetB')
    db.prepare('INSERT INTO notes (id, planet_id, text, source) VALUES (?, ?, ?, ?)').run(randomUUID(), p2, 'nota da B', 'capture')
    db.prepare('INSERT INTO planet_merge_proposals (id, planet_a_id, planet_b_id, similarity_score) VALUES (?, ?, ?, ?)').run(propId, p1, p2, 0.85)
    acceptMerge(propId)
    const noteMoved = db.prepare('SELECT planet_id FROM notes WHERE text = ?').get('nota da B') as { planet_id: string }
    expect(noteMoved.planet_id).toBe(p1)
    const p2After = db.prepare('SELECT confirmed FROM planets WHERE id = ?').get(p2) as { confirmed: number }
    expect(p2After.confirmed).toBe(0)
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/services/planet-manager.service.ts
import { getDb } from '../db/client.js'
import { createPlanet, confirmPlanet } from './planet.service.js'
import type { PlanetMergeProposal, PlanetSplitProposal } from '../types.js'
import { randomUUID } from 'crypto'

function rowToMerge(r: Record<string, unknown>): PlanetMergeProposal {
  return r as PlanetMergeProposal
}

export function getMergeProposals(): PlanetMergeProposal[] {
  return getDb().prepare("SELECT * FROM planet_merge_proposals WHERE status = 'pending' ORDER BY similarity_score DESC")
    .all().map(r => rowToMerge(r as Record<string, unknown>))
}

export function getSplitProposals(): PlanetSplitProposal[] {
  const rows = getDb().prepare("SELECT * FROM planet_split_proposals WHERE status = 'pending'").all() as Record<string, unknown>[]
  return rows.map(r => ({
    ...r,
    cluster_a: JSON.parse(r.cluster_a as string),
    cluster_b: JSON.parse(r.cluster_b as string),
  }) as PlanetSplitProposal)
}

export function acceptMerge(proposalId: string): void {
  const db = getDb()
  const proposal = db.prepare('SELECT * FROM planet_merge_proposals WHERE id = ?').get(proposalId) as PlanetMergeProposal | null
  if (!proposal) throw new Error('Proposal not found')

  // Sposta tutte le note del pianeta B nel pianeta A
  db.prepare("UPDATE notes SET planet_id = ? WHERE planet_id = ?").run(proposal.planet_a_id, proposal.planet_b_id)
  db.prepare("UPDATE intents SET planet_id = ? WHERE planet_id = ?").run(proposal.planet_a_id, proposal.planet_b_id)

  // Disabilita pianeta B (non confermato = nascosto)
  db.prepare("UPDATE planets SET confirmed = 0, updated_at = datetime('now') WHERE id = ?").run(proposal.planet_b_id)

  // Marca proposta come accettata
  db.prepare("UPDATE planet_merge_proposals SET status = 'accepted' WHERE id = ?").run(proposalId)
  console.log(`[PlanetManager] Merged planet ${proposal.planet_b_id} → ${proposal.planet_a_id}`)
}

export function rejectMerge(proposalId: string): void {
  getDb().prepare("UPDATE planet_merge_proposals SET status = 'rejected' WHERE id = ?").run(proposalId)
}

export function acceptSplit(proposalId: string): void {
  const db = getDb()
  const proposal = db.prepare('SELECT * FROM planet_split_proposals WHERE id = ?').get(proposalId) as Record<string, unknown> | null
  if (!proposal) throw new Error('Proposal not found')

  const clusterA = JSON.parse(proposal.cluster_a as string) as { name: string; note_ids: string[] }
  const clusterB = JSON.parse(proposal.cluster_b as string) as { name: string; note_ids: string[] }

  // Crea il nuovo pianeta B
  const newPlanet = createPlanet(clusterB.name, true)

  // Sposta le note del cluster B nel nuovo pianeta
  for (const noteId of clusterB.note_ids) {
    db.prepare('UPDATE notes SET planet_id = ? WHERE id = ?').run(newPlanet.id, noteId)
  }

  db.prepare("UPDATE planet_split_proposals SET status = 'accepted' WHERE id = ?").run(proposalId)
  console.log(`[PlanetManager] Split planet ${proposal.planet_id} — new planet: ${newPlanet.name}`)
}

export function rejectSplit(proposalId: string): void {
  getDb().prepare("UPDATE planet_split_proposals SET status = 'rejected' WHERE id = ?").run(proposalId)
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/planet-manager.service.test.ts
git add api/src/services/planet-manager.service.ts api/tests/planet-manager.service.test.ts
git commit -m "feat: planet manager - merge and split lifecycle"
```

---

## Task 8: Reasoning Service + Semantic Engine Orchestrator

- [ ] **Step 1: Reasoning Service**

```typescript
// api/src/services/reasoning.service.ts
import { getDb } from '../db/client.js'
import { generateInsights } from '../agents/reasoning.agent.js'
import { randomUUID } from 'crypto'
import type { Insight } from '../types.js'

export async function runReasoning(): Promise<void> {
  const db = getDb()

  const planets = db.prepare('SELECT id, name FROM planets WHERE confirmed = 1').all() as { id: string; name: string }[]
  const recentNotes = db.prepare('SELECT text FROM notes ORDER BY created_at DESC LIMIT 50').all() as { text: string }[]

  const planetsWithSamples = planets.map(p => {
    const samples = db.prepare('SELECT text FROM notes WHERE planet_id = ? ORDER BY created_at DESC LIMIT 5').all(p.id) as { text: string }[]
    return { ...p, note_count: (db.prepare('SELECT COUNT(*) as n FROM notes WHERE planet_id = ?').get(p.id) as { n: number }).n, sample_notes: samples.map(s => s.text) }
  })

  const totalNotes = (db.prepare('SELECT COUNT(*) as n FROM notes').get() as { n: number }).n

  const rawInsights = await generateInsights({
    planets: planetsWithSamples,
    recent_notes: recentNotes.map(n => n.text),
    total_notes: totalNotes,
  })

  for (const insight of rawInsights) {
    db.prepare(`
      INSERT INTO insights (id, type, title, body, planet_ids, surface_layer)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(randomUUID(), insight.type, insight.title, insight.body,
      JSON.stringify(insight.planet_ids), insight.surface_layer ?? 'mente')
  }

  db.prepare("UPDATE semantic_engine_state SET last_insight_at = datetime('now') WHERE id = 1").run()
  console.log(`[Reasoning] Generated ${rawInsights.length} insights`)
}

export function getUnsurfacedInsights(): Insight[] {
  const rows = getDb().prepare(`
    SELECT * FROM insights WHERE seen = 0 AND surface_layer = 'mente'
    ORDER BY created_at DESC LIMIT 3
  `).all() as Record<string, unknown>[]
  return rows.map(r => ({ ...r, planet_ids: JSON.parse(r.planet_ids as string), seen: Boolean(r.seen) }) as Insight)
}

export function markInsightSeen(insightId: string): void {
  getDb().prepare('UPDATE insights SET seen = 1 WHERE id = ?').run(insightId)
}
```

- [ ] **Step 2: Semantic Engine Orchestrator**

```typescript
// api/src/services/semantic-engine.service.ts
import { runAggregation } from './aggregator.service.js'
import { runReasoning } from './reasoning.service.js'
import { indexPendingNotes } from './etere.service.js'
import { getDb } from '../db/client.js'
import type { SemanticEngineStatus } from '../types.js'

let isRunning = false

export function getEngineStatus(): SemanticEngineStatus {
  const state = getDb().prepare('SELECT * FROM semantic_engine_state WHERE id = 1').get() as Record<string, unknown>
  return {
    last_aggregation_at: (state?.last_aggregation_at as string) ?? null,
    pending_note_count: (state?.pending_note_count as number) ?? 0,
    last_insight_at: (state?.last_insight_at as string) ?? null,
    is_running: isRunning,
  }
}

export async function runFullCycle(): Promise<void> {
  if (isRunning) { console.log('[Engine] Already running, skipping.'); return }
  isRunning = true
  console.log('[Engine] Starting full cycle...')
  try {
    await indexPendingNotes(100)   // 1. Indicizza note nell'Etere
    await runAggregation()          // 2. Aggrega corpus, proponi merge/split
    await runReasoning()            // 3. Genera insight cognitivi
    console.log('[Engine] Full cycle complete.')
  } catch (err) {
    console.error('[Engine] Cycle failed:', err)
  } finally {
    isRunning = false
  }
}

// Trigger automatico: 10+ nuove note non indicizzate
export async function triggerIfNeeded(): Promise<void> {
  const db = getDb()
  const pending = (db.prepare('SELECT COUNT(*) as n FROM notes WHERE etere_indexed = 0').get() as { n: number }).n
  if (pending >= 10) {
    console.log(`[Engine] ${pending} pending notes — triggering cycle.`)
    runFullCycle().catch(console.error) // Fire and forget
  }
}
```

- [ ] **Step 3: Scheduler notturno in server.ts**

```typescript
// Aggiungi a api/src/server.ts:
import { runFullCycle } from './services/semantic-engine.service.js'

function scheduleNightlyEngine() {
  const runAt5am = async () => {
    if (new Date().getHours() === 5) {
      console.log('[Scheduler] Nightly engine cycle...')
      await runFullCycle()
    }
  }
  setInterval(runAt5am, 60 * 60 * 1000)
  console.log('[Scheduler] Nightly engine scheduled')
}

if (config.nodeEnv !== 'test') scheduleNightlyEngine()
```

- [ ] **Step 4: Commit**

```bash
git add api/src/services/reasoning.service.ts api/src/services/semantic-engine.service.ts api/src/server.ts
git commit -m "feat: reasoning service and semantic engine orchestrator"
```

---

## Task 9: Routes Motore Semantico

```typescript
// api/src/routes/semantic-engine.ts
import type { FastifyInstance } from 'fastify'
import { getEngineStatus, runFullCycle } from '../services/semantic-engine.service.js'
import { getMergeProposals, getSplitProposals, acceptMerge, rejectMerge, acceptSplit, rejectSplit } from '../services/planet-manager.service.js'
import { getUnsurfacedInsights, markInsightSeen } from '../services/reasoning.service.js'
import { getEtereStats } from '../services/etere.service.js'

export async function semanticEngineRoutes(app: FastifyInstance) {
  // Stato del motore
  app.get('/engine/status', async (_req, reply) => reply.send(getEngineStatus()))

  // Trigger manuale ciclo completo
  app.post('/engine/run', async (_req, reply) => {
    runFullCycle().catch(console.error)
    return reply.send({ message: 'Engine cycle triggered' })
  })

  // Etere stats
  app.get('/etere/stats', async (_req, reply) => reply.send(getEtereStats()))

  // Insight non ancora visti
  app.get('/insights', async (_req, reply) => reply.send(getUnsurfacedInsights()))
  app.post<{ Params: { id: string } }>('/insights/:id/seen', async (req, reply) => {
    markInsightSeen(req.params.id)
    return reply.send({ success: true })
  })

  // Proposte fusione
  app.get('/planets/proposals/merge', async (_req, reply) => reply.send(getMergeProposals()))
  app.post<{ Params: { id: string } }>('/planets/proposals/merge/:id/accept', async (req, reply) => {
    acceptMerge(req.params.id)
    return reply.send({ success: true })
  })
  app.post<{ Params: { id: string } }>('/planets/proposals/merge/:id/reject', async (req, reply) => {
    rejectMerge(req.params.id)
    return reply.send({ success: true })
  })

  // Proposte divisione
  app.get('/planets/proposals/split', async (_req, reply) => reply.send(getSplitProposals()))
  app.post<{ Params: { id: string } }>('/planets/proposals/split/:id/accept', async (req, reply) => {
    acceptSplit(req.params.id)
    return reply.send({ success: true })
  })
  app.post<{ Params: { id: string } }>('/planets/proposals/split/:id/reject', async (req, reply) => {
    rejectSplit(req.params.id)
    return reply.send({ success: true })
  })
}
```

```typescript
// Registra in api/src/server.ts:
import { semanticEngineRoutes } from './routes/semantic-engine.js'
await app.register(semanticEngineRoutes)
```

- [ ] **Commit**

```bash
git add api/src/routes/semantic-engine.ts api/src/server.ts
git commit -m "feat: semantic engine routes - proposals, insights, status"
```

---

## Task 10: Test integrazione Piano 4 v3

```typescript
// api/tests/piano4.integration.test.ts
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import { initDb, closeDb } from '../src/db/client.js'
import { capturesRoutes } from '../src/routes/captures.js'
import { planetsRoutes } from '../src/routes/planets.js'
import { semanticEngineRoutes } from '../src/routes/semantic-engine.js'
import * as interpretationAgent from '../src/agents/interpretation.agent.js'
import * as embeddingAgent from '../src/agents/embedding.agent.js'
import * as clusteringAgent from '../src/agents/clustering.agent.js'
import * as reasoningAgent from '../src/agents/reasoning.agent.js'

vi.mock('../src/agents/interpretation.agent.js')
vi.mock('../src/agents/embedding.agent.js', () => ({
  generateEmbedding: vi.fn().mockResolvedValue({ values: Array(1536).fill(0.1), model: 'test', dimensions: 1536 }),
  cosineSimilarity: vi.fn().mockReturnValue(0.75),
  topKSimilar: vi.fn().mockImplementation((q, c, k) => c.slice(0, k).map((x: unknown) => ({ ...x as object, similarity: 0.75 }))),
}))
vi.mock('../src/agents/clustering.agent.js', () => ({
  clusterNotes: vi.fn().mockResolvedValue([]),
  detectMergeCandidate: vi.fn().mockResolvedValue({ should_merge: false, reason: 'ok', similarity: 0.3 }),
  detectSplitCandidate: vi.fn().mockResolvedValue({ should_split: false, reason: 'ok' }),
}))
vi.mock('../src/agents/reasoning.agent.js', () => ({
  generateInsights: vi.fn().mockResolvedValue([
    { type: 'connection', title: 'Test insight', body: 'Hai trovato una connessione', planet_ids: [], surface_layer: 'mente' }
  ]),
}))

describe('Piano 4 v3 Integration', () => {
  let app: ReturnType<typeof Fastify>

  beforeAll(async () => {
    initDb(':memory:')
    app = Fastify()
    await app.register(cors, { origin: true })
    await app.register(capturesRoutes)
    await app.register(planetsRoutes)
    await app.register(semanticEngineRoutes)
    await app.ready()
  })

  afterAll(async () => { await app.close(); closeDb() })

  it('engine status returns correct shape', async () => {
    const res = await app.inject({ method: 'GET', url: '/engine/status' })
    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body.is_running).toBe(false)
    expect(body).toHaveProperty('last_aggregation_at')
  })

  it('generates and retrieves insights', async () => {
    vi.mocked(interpretationAgent.interpretCapture).mockResolvedValue({
      type: 'context', content: 'Nota test', planet_hint: 'test', needs_clarification: false,
    })

    // Crea qualche nota
    await app.inject({ method: 'POST', url: '/captures', body: { rawText: 'pensiero filosofico', source: 'text' } })

    // Triggera ciclo motore
    const engineRes = await app.inject({ method: 'POST', url: '/engine/run' })
    expect(engineRes.statusCode).toBe(200)

    // Attendi brevemente per il ciclo asincrono
    await new Promise(r => setTimeout(r, 100))

    // Recupera insights
    const insightsRes = await app.inject({ method: 'GET', url: '/insights' })
    expect(insightsRes.statusCode).toBe(200)
  })

  it('merge proposals endpoint works', async () => {
    const res = await app.inject({ method: 'GET', url: '/planets/proposals/merge' })
    expect(res.statusCode).toBe(200)
    expect(Array.isArray(res.json())).toBe(true)
  })
})
```

- [ ] **Esegui tutti i test**

```bash
cd api && npx vitest run
# Expected: tutti verdi
git add api/tests/piano4.integration.test.ts
git commit -m "test: piano 4 v3 integration - semantic engine full cycle"
```
