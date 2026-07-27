# MIRROR v3 — Piano 2: Planet Generator

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use `- [ ]` syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Prerequisito:** Piano 1 v3 completato.

**Goal:** Generare pianeti pixel art isometrici per ogni Mondo cognitivo. Sostituisce il Creature Generator della v2. La logica di pipeline è analoga (Genome → Replicate → Sprite), ma il prompt è cosmologico invece che botanico, e lo stile visivo è **pixel art isometrica** (prospettiva 2.5D) invece di sprite animato flat.

**Stack aggiuntivo:** Sharp, BullMQ, Redis, Replicate API, Cloudflare R2, `@aws-sdk/client-s3`.

---

## Struttura File

```
api/
├── src/
│   ├── agents/
│   │   ├── interpretation.agent.ts   (Piano 1)
│   │   ├── genome.agent.ts           ← NUOVO: LLM → Genome cosmologico
│   │   └── image.agent.ts            ← NUOVO: Replicate isometrico
│   ├── services/
│   │   ├── planet.service.ts         (Piano 1 — esteso)
│   │   ├── image.service.ts          ← NUOVO: pipeline generazione
│   │   ├── sprite.service.ts         ← NUOVO: Sharp assembler
│   │   └── storage.service.ts        ← NUOVO: Cloudflare R2
│   ├── queues/
│   │   ├── queue.client.ts           ← NUOVO: BullMQ
│   │   └── evolution.worker.ts       ← NUOVO: worker asincrono
│   └── db/migrations/
│       └── 002_genome.sql            ← NUOVO
└── scripts/
    └── generate-planet-library.ts    ← NUOVO: 30 pianeti pre-generati
```

---

## Task 1: Dipendenze e migrazione

- [ ] **Step 1: Installa dipendenze**

```bash
cd api
npm install sharp bullmq ioredis @aws-sdk/client-s3 node-fetch
npm install -D @types/sharp
```

- [ ] **Step 2: Variabili env aggiuntive**

```bash
# Aggiungi ad api/.env
REPLICATE_API_KEY=your_key
REPLICATE_MODEL_VERSION=da_verificare_su_replicate_com
R2_ACCOUNT_ID=your_cf_account_id
R2_ACCESS_KEY_ID=your_r2_key
R2_SECRET_ACCESS_KEY=your_r2_secret
R2_BUCKET_NAME=mirror-planets
R2_PUBLIC_URL=https://pub-xxx.r2.dev
REDIS_URL=redis://localhost:6379
```

- [ ] **Step 3: Migrazione DB**

```sql
-- api/src/db/migrations/002_genome.sql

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
```

- [ ] **Step 4: Aggiorna initDb per migrazione 002**

```typescript
// In api/src/db/client.ts, dopo la migrazione 001:
try {
  const schema002 = readFileSync(join(__dirname, 'migrations/002_genome.sql'), 'utf-8')
  db.exec(schema002)
} catch { /* colonne già esistenti */ }
```

- [ ] **Step 5: Aggiorna config**

```typescript
// Aggiungi a api/src/config.ts:
replicate: {
  apiKey: process.env.REPLICATE_API_KEY ?? '',
  modelVersion: process.env.REPLICATE_MODEL_VERSION ?? '',
},
r2: {
  accountId: process.env.R2_ACCOUNT_ID ?? '',
  accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
  bucketName: process.env.R2_BUCKET_NAME ?? 'mirror-planets',
  publicUrl: process.env.R2_PUBLIC_URL ?? '',
},
redis: { url: process.env.REDIS_URL ?? 'redis://localhost:6379' },
```

- [ ] **Step 6: Commit**

```bash
git add api/src/db/migrations/002_genome.sql api/src/config.ts api/package.json
git commit -m "feat: planet generator dependencies and migration"
```

---

## Task 2: Tipi aggiuntivi

- [ ] **Step 1: Aggiungi a api/src/types.ts**

```typescript
// Aggiungi a api/src/types.ts

export type PlanetType = 'rocky' | 'gaseous' | 'aquatic' | 'desert' | 'arctic' | 'volcanic'

export type PlanetAnimationStyle =
  | 'slow_rotation'        // pianeta gassoso che ruota lentamente
  | 'surface_shimmer'      // riflessi su superfici acquatiche
  | 'atmospheric_pulse'    // atmosfera che pulsa
  | 'volcanic_activity'    // attività vulcanica sottile
  | 'arctic_aurora'        // aurora polare
  | 'desert_heatwave'      // onde di calore nel deserto

export interface PlanetEvolutionJob {
  planet_id: string
  from_stage: PlanetStage
  to_stage: PlanetStage
  trigger: 'note_threshold' | 'import' | 'manual'
}

export interface SpriteGenerationResult {
  spritesheet_url: string
  anchor_url: string
  frame_count: number
  frame_width: number
  frame_height: number
  animation_fps: number
}

export interface PlanetLibraryItem {
  id: string
  planet_type: PlanetType
  palette_primary: string
  spritesheet_url: string
  anchor_url: string
  frame_count: number
  frame_width: number
  frame_height: number
}
```

- [ ] **Step 2: Commit**

```bash
git add api/src/types.ts
git commit -m "feat: planet generator types"
```

---

## Task 3: Genome Agent — DNA cosmologico

- [ ] **Step 1: Test**

```typescript
// api/tests/genome.agent.test.ts
import { describe, it, expect, vi } from 'vitest'
import { generatePlanetGenome, buildPlanetImagePrompt } from '../src/agents/genome.agent.js'

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: { completions: { create: vi.fn() } }
  }))
}))

const mockResponse = {
  planet_name: 'Velthar',
  personality_profile: {
    dominant_themes: ['creatività', 'musica', 'sperimentazione'],
    energy_type: 'caotica_notturna',
    emotional_tone: 'intenso_gioioso',
    corpus_entropy: 0.78,
  },
  visual_dna: {
    palette: { primary: '#1a0a4e', secondary: '#3a2a8e', accent: '#7a5aee', glow: '#b09aff' },
    planet_type: 'gaseous',
    surface_features: ['bande_atmosferiche_viola', 'grande_vortice_luminoso'],
    atmosphere_color: '#c0a8ff',
    ring_system: true,
    moon_count: 2,
    luminosity: 0.8,
    animation_style: 'atmospheric_pulse',
  },
}

describe('GenomeAgent', () => {
  it('generates a planet genome from notes', async () => {
    const OpenAI = (await import('openai')).default
    const mock = new OpenAI()
    vi.mocked(mock.chat.completions.create).mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify(mockResponse) } }]
    } as any)

    const genome = await generatePlanetGenome('planet-id', ['note su musica', 'idee creative'])
    expect(genome.visual_dna.planet_type).toBeDefined()
    expect(genome.generation_params.base_seed).toBeTypeOf('number')
    expect(genome.visual_dna.palette.primary).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('builds a valid image prompt', () => {
    const genome = { ...mockResponse, planet_id: 'test', generation_params: {
      replicate_model: 'test', base_seed: 123,
      style_tokens: ['isometric pixel art planet'],
      negative_tokens: ['realistic'],
    }} as any
    const prompt = buildPlanetImagePrompt(genome, 'PIANETA')
    expect(prompt).toContain('isometric')
    expect(prompt).toContain('pixel art')
    expect(prompt).toContain('PIANETA')
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/agents/genome.agent.ts
import OpenAI from 'openai'
import { config } from '../config.js'
import type { PlanetGenome, PlanetType, PlanetAnimationStyle, PlanetStage } from '../types.js'

const client = new OpenAI({ apiKey: config.opencode.apiKey, baseURL: config.opencode.baseUrl })

const ANIMATION_MAP: Record<PlanetType, PlanetAnimationStyle> = {
  gaseous:   'atmospheric_pulse',
  aquatic:   'surface_shimmer',
  rocky:     'slow_rotation',
  volcanic:  'volcanic_activity',
  arctic:    'arctic_aurora',
  desert:    'desert_heatwave',
}

// Mapping tema → tipo di pianeta
const THEME_TO_TYPE: Record<string, PlanetType> = {
  creativo: 'gaseous', artistico: 'gaseous', musicale: 'gaseous',
  lavoro: 'rocky', tecnico: 'rocky', studio: 'rocky', programmazione: 'rocky',
  salute: 'aquatic', benessere: 'aquatic', sport: 'aquatic',
  personale: 'arctic', riflessione: 'arctic', filosofia: 'arctic',
  urgente: 'volcanic', stress: 'volcanic', caos: 'volcanic',
  relax: 'desert', ozio: 'desert', viaggi: 'desert',
}

const STYLE_TOKENS = [
  'isometric pixel art planet', 'space background', '16-bit style',
  'pixel planet with atmosphere', 'cosmic', 'ethereal glow', 'transparent background',
]

const NEGATIVE_TOKENS = [
  'realistic', 'photograph', '3d render', 'text', 'watermark',
  'anime', 'cartoon character', 'creature', 'animal',
]

const SYSTEM_PROMPT = `Sei un cosmografo cognitivo. Analizzi pensieri e note di un utente
e crei il DNA visivo di un pianeta che rappresenta quel Mondo mentale.

Rispondi SOLO con JSON valido:
{
  "planet_name": "nome cosmico evocativo, 1-2 sillabe (es: Velthar, Oryn, Keth)",
  "personality_profile": {
    "dominant_themes": ["tema1", "tema2", "tema3"],
    "energy_type": "descrizione energia del Mondo",
    "emotional_tone": "tono emotivo dominante",
    "corpus_entropy": 0.0-1.0
  },
  "visual_dna": {
    "palette": {
      "primary": "#hex (colore dominante superficie)",
      "secondary": "#hex",
      "accent": "#hex",
      "glow": "#hex (colore atmosfera/bioluminescenza)"
    },
    "planet_type": "rocky|gaseous|aquatic|desert|arctic|volcanic",
    "surface_features": ["feature1", "feature2"],
    "atmosphere_color": "#hex",
    "ring_system": boolean,
    "moon_count": 0-3,
    "luminosity": 0.0-1.0,
    "animation_style": "slow_rotation|surface_shimmer|atmospheric_pulse|volcanic_activity|arctic_aurora|desert_heatwave"
  }
}

Regole:
- Il nome deve sembrare cosmico, non una parola comune italiana
- planet_type deve riflettere l'energia del corpus (creativo→gaseous, lavoro→rocky, salute→aquatic)
- luminosity alta (0.8+) = Mondo molto attivo, bassa (0.2) = dormiente
- ring_system = true se il Mondo ha molti sotto-temi correlati
- moon_count = numero di sotto-temi distinti rilevati`

function generateSeed(planetId: string): number {
  let hash = 0
  for (let i = 0; i < planetId.length; i++) {
    hash = ((hash << 5) - hash) + planetId.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash) % 999999
}

export async function generatePlanetGenome(
  planetId: string,
  notes: string[]
): Promise<PlanetGenome> {
  const corpus = notes.slice(0, 50).join('\n').slice(0, 4000)

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Note dell'utente:\n${corpus}` },
    ],
    temperature: 0.7,
    max_tokens: 600,
  })

  let parsed: typeof mockFallback
  const mockFallback = {
    planet_name: 'Orbix',
    personality_profile: { dominant_themes: ['generico'], energy_type: 'neutro', emotional_tone: 'silenzioso', corpus_entropy: 0.5 },
    visual_dna: {
      palette: { primary: '#1a1a3e', secondary: '#2a2a6e', accent: '#5a5aae', glow: '#9a9aee' },
      planet_type: 'rocky' as PlanetType,
      surface_features: ['crateri_lisci', 'pianure_grigie'],
      atmosphere_color: '#8888cc',
      ring_system: false, moon_count: 0, luminosity: 0.5,
      animation_style: 'slow_rotation' as PlanetAnimationStyle,
    },
  }

  try {
    parsed = JSON.parse(response.choices[0]?.message?.content ?? '{}')
  } catch {
    parsed = mockFallback
  }

  const planetType = parsed.visual_dna?.planet_type ?? 'rocky'
  const animStyle = ANIMATION_MAP[planetType as PlanetType] ?? 'slow_rotation'

  return {
    planet_id: planetId,
    name: parsed.planet_name ?? 'Orbix',
    personality_profile: parsed.personality_profile ?? mockFallback.personality_profile,
    visual_dna: {
      ...parsed.visual_dna,
      animation_style: animStyle,
    },
    generation_params: {
      replicate_model: config.replicate.modelVersion,
      base_seed: generateSeed(planetId),
      style_tokens: STYLE_TOKENS,
      negative_tokens: NEGATIVE_TOKENS,
    },
  } as PlanetGenome
}

export function buildPlanetImagePrompt(genome: PlanetGenome, stage: PlanetStage): string {
  const { visual_dna: dna, generation_params: params } = genome
  const features = dna.surface_features.join(', ')
  const rings = dna.ring_system ? 'with prominent ring system' : ''
  const moons = dna.moon_count > 0 ? `${dna.moon_count} visible moons` : ''

  return [
    ...params.style_tokens,
    `${dna.planet_type} planet`,
    `color: ${dna.palette.primary} primary, ${dna.atmosphere_color} atmosphere`,
    features,
    rings,
    moons,
    `luminosity ${Math.round(dna.luminosity * 100)}%`,
    `stage: ${stage}`,
    `glow: ${dna.palette.glow}`,
  ].filter(Boolean).join(', ')
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/genome.agent.test.ts
git add api/src/agents/genome.agent.ts api/tests/genome.agent.test.ts
git commit -m "feat: planet genome agent - cosmological visual DNA"
```

---

## Task 4: Image Agent (Replicate isometrico)

- [ ] **Step 1: Test**

```typescript
// api/tests/image.agent.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { generateBasePlanet, evolvePlanet } from '../src/agents/image.agent.js'

vi.stubGlobal('fetch', vi.fn())

const mockGenome = {
  planet_id: 'test', name: 'Velthar',
  visual_dna: {
    palette: { primary: '#1a0a4e', secondary: '#3a2a8e', accent: '#7a5aee', glow: '#b09aff' },
    planet_type: 'gaseous', surface_features: ['bande_viola'],
    atmosphere_color: '#c0a8ff', ring_system: true, moon_count: 1,
    luminosity: 0.8, animation_style: 'atmospheric_pulse',
  },
  personality_profile: { dominant_themes: ['musica'], energy_type: 'caotica', emotional_tone: 'intenso', corpus_entropy: 0.7 },
  generation_params: {
    replicate_model: 'test-model', base_seed: 12345,
    style_tokens: ['isometric pixel art planet'],
    negative_tokens: ['realistic'],
  },
} as any

describe('ImageAgent', () => {
  beforeEach(() => vi.clearAllMocks())

  it('calls Replicate and returns URLs', async () => {
    const mockFetch = vi.mocked(fetch)
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'pred-1', status: 'starting' }) } as Response)
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'succeeded', output: ['https://test.com/planet.png'] }) } as Response)

    const urls = await generateBasePlanet(mockGenome, 'PIANETA')
    expect(urls).toHaveLength(1)
    expect(urls[0]).toContain('https://')
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/agents/image.agent.ts
// Nota: fetch è nativo in Node 18+. Se Node < 18, importa node-fetch
import { config } from '../config.js'
import { buildPlanetImagePrompt } from './genome.agent.js'
import type { PlanetGenome, PlanetStage } from '../types.js'

const REPLICATE_API_URL = 'https://api.replicate.com/v1/predictions'
const POLL_INTERVAL_MS = 2000
const MAX_POLLS = 30

// Feature visive aggiuntive per ogni stadio
const STAGE_EVOLUTIONS: Record<string, string> = {
  PROTO_PIANETA: 'forming planet, protoplanetary disk visible, unstable surface',
  PIANETA:       'fully formed planet, stable atmosphere, defined surface features',
  SISTEMA:       'mature planet with multiple visible moons, rich surface detail',
  GALASSIA:      'ancient massive planet, complex atmospheric layers, iconic cosmic presence',
}

async function pollPrediction(id: string): Promise<string[]> {
  for (let i = 0; i < MAX_POLLS; i++) {
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS))
    const res = await fetch(`${REPLICATE_API_URL}/${id}`, {
      headers: { Authorization: `Token ${config.replicate.apiKey}` },
    })
    const data = await res.json() as { status: string; output?: string[]; error?: string }
    if (data.status === 'succeeded') return data.output ?? []
    if (data.status === 'failed') throw new Error(`Replicate failed: ${data.error}`)
  }
  throw new Error('Replicate polling timeout')
}

async function callReplicate(body: Record<string, unknown>): Promise<string[]> {
  const res = await fetch(REPLICATE_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Token ${config.replicate.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ version: config.replicate.modelVersion, input: body }),
  })
  if (!res.ok) throw new Error(`Replicate error: ${res.status}`)
  const pred = await res.json() as { id: string; status: string; output?: string[] }
  if (pred.status === 'succeeded') return pred.output ?? []
  return pollPrediction(pred.id)
}

export async function generateBasePlanet(genome: PlanetGenome, stage: PlanetStage): Promise<string[]> {
  const prompt = buildPlanetImagePrompt(genome, stage)
  return callReplicate({
    prompt,
    negative_prompt: genome.generation_params.negative_tokens.join(', '),
    seed: genome.generation_params.base_seed,
    num_outputs: 4,
    width: 512, height: 512,
    guidance_scale: 7.5,
    num_inference_steps: 30,
  })
}

export async function evolvePlanet(
  genome: PlanetGenome,
  toStage: PlanetStage,
  anchorImageUrl: string
): Promise<string[]> {
  const basePrompt = buildPlanetImagePrompt(genome, toStage)
  const evolutionAddition = STAGE_EVOLUTIONS[toStage] ?? ''
  const fullPrompt = `${basePrompt}, ${evolutionAddition}, maintain same color palette and planet identity`

  return callReplicate({
    prompt: fullPrompt,
    negative_prompt: genome.generation_params.negative_tokens.join(', '),
    image: anchorImageUrl,
    prompt_strength: 0.45,
    seed: genome.generation_params.base_seed + Object.keys(STAGE_EVOLUTIONS).indexOf(toStage) + 1,
    num_outputs: 4,
    width: 512, height: 512,
    guidance_scale: 7.5,
    num_inference_steps: 30,
  })
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/image.agent.test.ts
git add api/src/agents/image.agent.ts api/tests/image.agent.test.ts
git commit -m "feat: image agent - Replicate isometric planet generation"
```

---

## Task 5: Sprite Service

Dimensioni isometriche: i pianeti sono più grandi degli sprite v2 — iniziano a 96×96px.

- [ ] **Step 1: Test**

```typescript
// api/tests/sprite.service.test.ts
import { describe, it, expect, vi } from 'vitest'
import { getFrameDimensions, assembleSpriteSheet } from '../src/services/sprite.service.js'

vi.mock('sharp', () => ({
  default: vi.fn().mockImplementation(() => ({
    resize: vi.fn().mockReturnThis(),
    toBuffer: vi.fn().mockResolvedValue(Buffer.from('img')),
    composite: vi.fn().mockReturnThis(),
    png: vi.fn().mockReturnThis(),
  }))
}))
vi.mock('node-fetch', () => ({ default: vi.fn().mockResolvedValue({ arrayBuffer: async () => new ArrayBuffer(100) }) }))

describe('SpriteService', () => {
  it('returns correct dimensions per stage', () => {
    expect(getFrameDimensions('NEBULOSA').width).toBe(64)
    expect(getFrameDimensions('PIANETA').width).toBe(96)
    expect(getFrameDimensions('GALASSIA').width).toBe(128)
  })

  it('assembles spritesheet from URLs', async () => {
    const urls = ['https://a.com/1.png', 'https://a.com/2.png', 'https://a.com/3.png', 'https://a.com/4.png']
    const result = await assembleSpriteSheet(urls, 'PIANETA')
    expect(result.frameCount).toBe(4)
    expect(result.frameWidth).toBe(96)
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// api/src/services/sprite.service.ts
import sharp from 'sharp'
import fetch from 'node-fetch'
import type { PlanetStage } from '../types.js'

interface FrameDimensions { width: number; height: number; fps: number }

// Pianeti isometrici: partono da 64 e crescono fino a 128
const STAGE_DIMS: Record<string, FrameDimensions> = {
  NEBULOSA:     { width: 64,  height: 64,  fps: 3 },
  PROTO_PIANETA:{ width: 64,  height: 64,  fps: 4 },
  PIANETA:      { width: 96,  height: 96,  fps: 5 },
  SISTEMA:      { width: 96,  height: 96,  fps: 6 },
  GALASSIA:     { width: 128, height: 128, fps: 7 },
}

export function getFrameDimensions(stage: PlanetStage): FrameDimensions {
  return STAGE_DIMS[stage] ?? { width: 64, height: 64, fps: 4 }
}

async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url)
  return Buffer.from(await res.arrayBuffer())
}

export async function assembleSpriteSheet(frameUrls: string[], stage: PlanetStage) {
  const dims = getFrameDimensions(stage)
  const frameBuffers = await Promise.all(
    frameUrls.map(url => downloadImage(url).then(buf =>
      sharp(buf).resize(dims.width, dims.height, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      }).toBuffer()
    ))
  )

  const totalWidth = dims.width * frameBuffers.length
  const composites = frameBuffers.map((buf, i) => ({ input: buf, left: i * dims.width, top: 0 }))

  const spritesheet = await sharp({
    create: { width: totalWidth, height: dims.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite(composites).png().toBuffer()

  return { buffer: spritesheet, frameCount: frameBuffers.length, frameWidth: dims.width, frameHeight: dims.height, fps: dims.fps, totalWidth }
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run tests/sprite.service.test.ts
git add api/src/services/sprite.service.ts api/tests/sprite.service.test.ts
git commit -m "feat: sprite service - isometric planet assembly"
```

---

## Task 6: Storage Service

```typescript
// api/src/services/storage.service.ts
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { config } from '../config.js'

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${config.r2.accountId}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: config.r2.accessKeyId, secretAccessKey: config.r2.secretAccessKey },
})

export function buildPublicUrl(key: string): string {
  return `${config.r2.publicUrl}/${key}`
}

export async function uploadSprite(buffer: Buffer, key: string): Promise<string> {
  await s3.send(new PutObjectCommand({
    Bucket: config.r2.bucketName,
    Key: key, Body: buffer,
    ContentType: 'image/png',
    CacheControl: 'public, max-age=31536000, immutable',
  }))
  return buildPublicUrl(key)
}
```

- [ ] **Commit**

```bash
git add api/src/services/storage.service.ts
git commit -m "feat: storage service - R2 upload"
```

---

## Task 7: Image Service (orchestrator)

```typescript
// api/src/services/image.service.ts
import fetch from 'node-fetch'
import { getDb } from '../db/client.js'
import { generateBasePlanet, evolvePlanet } from '../agents/image.agent.js'
import { assembleSpriteSheet } from './sprite.service.js'
import { uploadSprite } from './storage.service.js'
import type { PlanetGenome, PlanetStage } from '../types.js'

function getPlanetFromLibrary(planetType: string): { spritesheetUrl: string; anchorUrl: string } | null {
  const db = getDb()
  const item = db.prepare(
    'SELECT * FROM planet_library WHERE planet_type = ? ORDER BY RANDOM() LIMIT 1'
  ).get(planetType) as { spritesheet_url: string; anchor_url: string } | null
  if (!item) return null
  return { spritesheetUrl: item.spritesheet_url, anchorUrl: item.anchor_url }
}

export async function generateStageSprite(
  genome: PlanetGenome, stage: PlanetStage, anchorImageUrl?: string
) {
  const db = getDb()
  let frameUrls: string[]

  if (stage === 'NEBULOSA') {
    // Usa la libreria pre-generata per la NEBULOSA (cold start istantaneo)
    const library = getPlanetFromLibrary(genome.visual_dna.planet_type)
    if (library) {
      const sprites = JSON.parse(
        (db.prepare('SELECT stage_sprites FROM planets WHERE id = ?')
          .get(genome.planet_id) as { stage_sprites: string })?.stage_sprites ?? '{}'
      )
      sprites['NEBULOSA'] = {
        spritesheet_url: library.spritesheetUrl, anchor_url: library.anchorUrl,
        frame_count: 4, frame_width: 64, frame_height: 64, animation_fps: 3,
      }
      db.prepare("UPDATE planets SET stage_sprites = ? WHERE id = ?")
        .run(JSON.stringify(sprites), genome.planet_id)
      return { spritesheet_url: library.spritesheetUrl, anchor_url: library.anchorUrl }
    }
    frameUrls = await generateBasePlanet(genome, stage)
  } else {
    if (!anchorImageUrl) throw new Error('anchorImageUrl required for non-NEBULOSA stages')
    frameUrls = await evolvePlanet(genome, stage, anchorImageUrl)
  }

  const { buffer, frameCount, frameWidth, frameHeight, fps } = await assembleSpriteSheet(frameUrls, stage)
  const baseKey = `planets/${genome.planet_id}/${stage.toLowerCase()}`
  const anchorBuffer = Buffer.from(await fetch(frameUrls[0]).then(r => r.arrayBuffer()))

  const [spritesheetUrl, anchorUrl] = await Promise.all([
    uploadSprite(buffer, `${baseKey}_sheet.png`),
    uploadSprite(anchorBuffer, `${baseKey}_anchor.png`),
  ])

  const existing = db.prepare('SELECT stage_sprites FROM planets WHERE id = ?')
    .get(genome.planet_id) as { stage_sprites: string } | null
  const sprites = JSON.parse(existing?.stage_sprites ?? '{}')
  sprites[stage] = { spritesheet_url: spritesheetUrl, anchor_url: anchorUrl, frame_count: frameCount, frame_width: frameWidth, frame_height: frameHeight, animation_fps: fps }
  db.prepare("UPDATE planets SET stage_sprites = ?, updated_at = datetime('now') WHERE id = ?")
    .run(JSON.stringify(sprites), genome.planet_id)

  return { spritesheet_url: spritesheetUrl, anchor_url: anchorUrl, frame_count: frameCount, frame_width: frameWidth, frame_height: frameHeight, animation_fps: fps }
}
```

- [ ] **Commit**

```bash
git add api/src/services/image.service.ts
git commit -m "feat: image service - planet sprite generation pipeline"
```

---

## Task 8: BullMQ Evolution Queue

```typescript
// api/src/queues/queue.client.ts
import { Queue, Worker } from 'bullmq'
import { config } from '../config.js'
import type { PlanetEvolutionJob } from '../types.js'

const connection = { url: config.redis.url }
export const evolutionQueue = new Queue<PlanetEvolutionJob>('planet-evolution', { connection })

export function createEvolutionWorker(processor: (job: { data: PlanetEvolutionJob }) => Promise<void>): Worker {
  return new Worker<PlanetEvolutionJob>('planet-evolution', processor, { connection, concurrency: 1 })
}
```

```typescript
// api/src/queues/evolution.worker.ts
import { getDb } from '../db/client.js'
import { generatePlanetGenome } from '../agents/genome.agent.js'
import { generateStageSprite } from '../services/image.service.js'
import type { PlanetEvolutionJob } from '../types.js'

export async function processEvolutionJob(job: PlanetEvolutionJob): Promise<void> {
  const db = getDb()

  const notes = db.prepare('SELECT text FROM notes WHERE planet_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(job.planet_id) as { text: string }[]
  const noteTexts = notes.map(n => n.text)

  const existing = db.prepare('SELECT genome FROM planets WHERE id = ?').get(job.planet_id) as { genome: string | null }
  let genome = existing?.genome ? JSON.parse(existing.genome) : null

  if (!genome) {
    genome = await generatePlanetGenome(job.planet_id, noteTexts)
    // Aggiorna nome pianeta con quello generato dal genome
    db.prepare("UPDATE planets SET genome = ?, name = ?, updated_at = datetime('now') WHERE id = ?")
      .run(JSON.stringify(genome), genome.name, job.planet_id)
  }

  const spritesRow = db.prepare('SELECT stage_sprites FROM planets WHERE id = ?')
    .get(job.planet_id) as { stage_sprites: string }
  const sprites = JSON.parse(spritesRow?.stage_sprites ?? '{}')
  const anchorUrl = sprites[job.from_stage]?.anchor_url

  await generateStageSprite(genome, job.to_stage, anchorUrl)
  console.log(`[Evolution] ${genome.name}: ${job.from_stage} → ${job.to_stage}`)
}
```

- [ ] **Aggiungi worker al server**

```typescript
// In api/src/server.ts, dopo initDb():
import { createEvolutionWorker } from './queues/queue.client.js'
import { processEvolutionJob } from './queues/evolution.worker.js'

if (config.nodeEnv !== 'test') {
  const worker = createEvolutionWorker(async (job) => processEvolutionJob(job.data))
  worker.on('completed', j => console.log(`[Worker] ${j.id} done`))
  worker.on('failed', (j, err) => console.error(`[Worker] ${j?.id} failed:`, err))
}
```

- [ ] **Aggiorna planet.service per accodare evolution**

```typescript
// Aggiungi a api/src/services/planet.service.ts
import { evolutionQueue } from '../queues/queue.client.js'

export async function checkAndQueueEvolution(planet: Planet): Promise<Planet> {
  const evolved = checkEvolution(planet)
  if (evolved.stage !== planet.stage) {
    await evolutionQueue.add('evolve', {
      planet_id: planet.id,
      from_stage: planet.stage,
      to_stage: evolved.stage,
      trigger: 'note_threshold',
    }, { attempts: 3, backoff: { type: 'exponential', delay: 5000 } })
  }
  return evolved
}
```

- [ ] **Commit**

```bash
git add api/src/queues/ api/src/server.ts api/src/services/planet.service.ts
git commit -m "feat: BullMQ evolution queue for planet stage transitions"
```

---

## Task 9: Script Planet Library (one-shot)

```typescript
// api/scripts/generate-planet-library.ts
// Eseguire UNA SOLA VOLTA: npm run generate-library
import 'dotenv/config'
import { initDb, getDb } from '../src/db/client.js'
import { generatePlanetGenome } from '../src/agents/genome.agent.js'
import { generateBasePlanet } from '../src/agents/image.agent.js'
import { assembleSpriteSheet } from '../src/services/sprite.service.js'
import { uploadSprite } from '../src/services/storage.service.js'
import { randomUUID } from 'crypto'

const PLANET_TYPES = ['rocky', 'gaseous', 'aquatic', 'desert', 'arctic', 'volcanic'] as const
const PALETTE_VARIANTS = [
  { primary: '#1a0a2e', label: 'deep_violet' },
  { primary: '#1a0a0a', label: 'crimson' },
  { primary: '#0a1a0a', label: 'emerald' },
  { primary: '#0a0a2e', label: 'midnight_blue' },
  { primary: '#1a1a0a', label: 'amber' },
]

async function run() {
  initDb()
  const db = getDb()
  console.log('Generating Planet Library (30 planets)...\n')

  for (const type of PLANET_TYPES) {
    for (const palette of PALETTE_VARIANTS) {
      const fakeId = randomUUID()
      try {
        const genome = await generatePlanetGenome(fakeId, [`pensieri di un pianeta ${type}`])
        genome.visual_dna.planet_type = type as typeof genome.visual_dna.planet_type
        genome.visual_dna.palette.primary = palette.primary

        const frameUrls = await generateBasePlanet(genome, 'NEBULOSA')
        const { buffer, frameCount, frameWidth, frameHeight } = await assembleSpriteSheet(frameUrls, 'NEBULOSA')
        const key = `library/planet_${type}_${palette.label}`
        const [ssUrl, anchorUrl] = await Promise.all([
          uploadSprite(buffer, `${key}_sheet.png`),
          uploadSprite(Buffer.from(await fetch(frameUrls[0]).then(r => r.arrayBuffer())), `${key}_anchor.png`),
        ])

        db.prepare(`INSERT OR REPLACE INTO planet_library (id, planet_type, palette_primary, spritesheet_url, anchor_url, frame_count, frame_width, frame_height) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(randomUUID(), type, palette.primary, ssUrl, anchorUrl, frameCount, frameWidth, frameHeight)

        console.log(`  ✓ ${type}/${palette.label}`)
        await new Promise(r => setTimeout(r, 3000))
      } catch (err) {
        console.error(`  ✗ ${type}/${palette.label}: ${err}`)
      }
    }
  }
  console.log('\nDone.')
  process.exit(0)
}
run()
```

```json
// Aggiungi in api/package.json scripts:
"generate-library": "tsx scripts/generate-planet-library.ts"
```

- [ ] **Commit**

```bash
git add api/scripts/generate-planet-library.ts
git commit -m "feat: planet library generation script"
```
