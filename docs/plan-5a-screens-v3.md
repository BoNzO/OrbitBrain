# MIRROR v3 — Piano 5A: Schermate Mancanti

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use `- [ ]` syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Prerequisito:** Piano 3 v3 completato. Piano 4 v3 consigliato (Essenza usa l'Etere search).

**Differenze rispetto al Piano 5A v2:**
- `Creature` → `Planet` ovunque (nomi, tipi, API, componenti)
- `CreatureCanvas` → `PlanetCanvas`
- `ContextNodesList` → `PlanetNotesList` (le note sono ora un tipo dedicato, non ContextNode)
- `PinchCreature` → `PlanetPinchSplit` (stesso mechanic, nome aggiornato)
- `useCreatureDetail` → `usePlanetDetail`
- Colori: `purple-*` → `blue-*` (tema cosmico)
- La Memoria mostra il sistema solare storico, non la griglia creature

---

## Struttura File

```
web/src/
├── app/
│   ├── planet/[id]/page.tsx          ← NUOVO (era creature/[id])
│   ├── essenza/page.tsx              ← aggiornato (planet refs + blue)
│   └── memoria/page.tsx              ← aggiornato (sistema solare storico)
├── components/
│   └── planet/
│       ├── PlanetDetail.tsx          ← NUOVO
│       ├── PlanetIntentsList.tsx     ← NUOVO (era IntentsList)
│       ├── PlanetNotesList.tsx       ← NUOVO (era ContextNodesList → ora Note)
│       └── PlanetPinchSplit.tsx      ← NUOVO (era PinchCreature)
├── hooks/
│   ├── usePlanetDetail.ts            ← NUOVO (era useCreatureDetail)
│   ├── useEtereSearch.ts             ← aggiornato (planet refs)
│   └── useMemoria.ts                 ← aggiornato (sistema solare storico)
└── __tests__/
    ├── components/
    │   ├── PlanetPinchSplit.test.tsx
    │   └── EtereSearch.test.tsx
    └── hooks/
        └── usePlanetDetail.test.ts
```

---

## Task 1: Tipi aggiuntivi e API client

**Files:**
- Update: `web/src/lib/types.ts`
- Update: `web/src/lib/api.ts`

- [ ] **Step 1: Aggiungi tipi mancanti a types.ts**

```typescript
// Aggiungi a web/src/lib/types.ts

export interface EtereStats {
  total_captures: number
  indexed_captures: number
  pending_captures: number
  coverage_percentage: number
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

export interface Insight {
  id: string
  type: 'connection' | 'pattern' | 'contradiction' | 'abandoned' | 'emerging'
  title: string
  body: string
  planet_ids: string[]
  seen: boolean
  surface_layer: string | null
  created_at: string
}

export interface MemoriaSnapshot {
  period: 'week' | 'month' | '3months' | 'year'
  label: string
  date: string
  planets: Array<{
    id: string
    name: string
    stage: PlanetStage
    mass: number
    orbital_distance: number
  }>
}
```

- [ ] **Step 2: Aggiungi endpoint mancanti ad api.ts**

```typescript
// Aggiungi a web/src/lib/api.ts

// Nel blocco planets:
saturation: (id: string) =>
  fetchApi<{ planet_id: string; state: string }>(`/planets/${id}/saturation`),

// Nuovo blocco engine:
engine: {
  status: () => fetchApi('/engine/status'),
  run: () => fetchApi('/engine/run', { method: 'POST' }),
  mergeProposals: () => fetchApi<import('./types').PlanetMergeProposal[]>('/planets/proposals/merge'),
  splitProposals: () => fetchApi<import('./types').PlanetSplitProposal[]>('/planets/proposals/split'),
  acceptMerge: (id: string) => fetchApi(`/planets/proposals/merge/${id}/accept`, { method: 'POST' }),
  rejectMerge: (id: string) => fetchApi(`/planets/proposals/merge/${id}/reject`, { method: 'POST' }),
  acceptSplit: (id: string) => fetchApi(`/planets/proposals/split/${id}/accept`, { method: 'POST' }),
  rejectSplit: (id: string) => fetchApi(`/planets/proposals/split/${id}/reject`, { method: 'POST' }),
},

// Nuovo blocco insights:
insights: {
  list: () => fetchApi<import('./types').Insight[]>('/insights'),
  markSeen: (id: string) => fetchApi(`/insights/${id}/seen`, { method: 'POST' }),
},
```

- [ ] **Step 3: Commit**

```bash
git add web/src/lib/types.ts web/src/lib/api.ts
git commit -m "feat: 5A v3 types and API client updates"
```

---

## Task 2: Hook usePlanetDetail

**Files:**
- Create: `web/src/hooks/usePlanetDetail.ts`
- Create: `web/src/__tests__/hooks/usePlanetDetail.test.ts`

- [ ] **Step 1: Test**

```typescript
// web/src/__tests__/hooks/usePlanetDetail.test.ts
import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { usePlanetDetail } from '@/hooks/usePlanetDetail'

vi.mock('@/lib/api', () => ({
  api: {
    planets: {
      get: vi.fn().mockResolvedValue({
        id: 'p1', name: 'Velthar', stage: 'PIANETA',
        orbital_distance: 0.2, mass: 15, confirmed: true,
        genome: null, stage_sprites: {}, last_note_at: null,
        created_at: new Date().toISOString(),
      }),
      intents: vi.fn().mockResolvedValue([
        { id: 'i1', planet_id: 'p1', text: 'Task aperto', status: 'open', urgency: 'oggi', snooze_until: null, created_at: new Date().toISOString() }
      ]),
      notes: vi.fn().mockResolvedValue([
        { id: 'n1', planet_id: 'p1', text: 'Una nota', title: null, source: 'capture', original_date: null, created_at: new Date().toISOString() }
      ]),
    },
    surface: {
      complete: vi.fn().mockResolvedValue({}),
      snooze: vi.fn().mockResolvedValue({}),
    }
  }
}))

describe('usePlanetDetail', () => {
  it('loads planet, intents, and notes', async () => {
    const { result } = renderHook(() => usePlanetDetail('p1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.planet?.name).toBe('Velthar')
    expect(result.current.intents).toHaveLength(1)
    expect(result.current.notes).toHaveLength(1)
  })

  it('exposes complete and snooze actions', () => {
    const { result } = renderHook(() => usePlanetDetail('p1'))
    expect(result.current.completeIntent).toBeTypeOf('function')
    expect(result.current.snoozeIntent).toBeTypeOf('function')
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// web/src/hooks/usePlanetDetail.ts
import useSWR from 'swr'
import { api } from '@/lib/api'
import type { Planet, Intent, Note } from '@/lib/types'

export function usePlanetDetail(id: string) {
  const { data: planet, isLoading: loadingPlanet, mutate: mutatePlanet } =
    useSWR<Planet>(id ? `/planets/${id}` : null, () => api.planets.get(id), { refreshInterval: 15_000 })

  const { data: intents, isLoading: loadingIntents, mutate: mutateIntents } =
    useSWR<Intent[]>(id ? `/planets/${id}/intents` : null, () => api.planets.intents(id))

  const { data: notes, isLoading: loadingNotes } =
    useSWR<Note[]>(id ? `/planets/${id}/notes` : null, () => api.planets.notes(id))

  const completeIntent = async (intentId: string) => {
    await api.surface.complete(intentId)
    mutateIntents()
  }

  const snoozeIntent = async (intentId: string) => {
    await api.surface.snooze(intentId)
    mutateIntents()
  }

  return {
    planet,
    intents: intents ?? [],
    notes: notes ?? [],
    isLoading: loadingPlanet || loadingIntents || loadingNotes,
    completeIntent,
    snoozeIntent,
    mutate: mutatePlanet,
  }
}
```

- [ ] **Step 3: Test + commit**

```bash
cd web && npx vitest run src/__tests__/hooks/usePlanetDetail.test.ts
git add web/src/hooks/usePlanetDetail.ts web/src/__tests__/hooks/usePlanetDetail.test.ts
git commit -m "feat: usePlanetDetail hook"
```

---

## Task 3: PlanetPinchSplit — Fidget toy

Identico a PinchCreature del Piano 5A v2. Stesso mechanic (3s hold + snap), solo nome e colori aggiornati.

- [ ] **Step 1: Test**

```typescript
// web/src/__tests__/components/PlanetPinchSplit.test.tsx
import { render } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { PlanetPinchSplit } from '@/components/planet/PlanetPinchSplit'

HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  drawImage: vi.fn(), clearRect: vi.fn(),
})

const mockPlanet = {
  id: 'p1', name: 'Velthar', stage: 'SISTEMA' as const,
  orbital_distance: 0.1, mass: 45, confirmed: true,
  genome: { visual_dna: { palette: { glow: '#a0c0ff', primary: '#1a3a8e', accent: '#5a8aff' }, planet_type: 'gaseous', ring_system: true, moon_count: 2 } },
  stage_sprites: {}, last_note_at: null, created_at: new Date().toISOString(),
}

describe('PlanetPinchSplit', () => {
  it('renders without crashing', () => {
    const { container } = render(<PlanetPinchSplit planet={mockPlanet} onSplit={vi.fn()} />)
    expect(container.firstChild).toBeDefined()
  })

  it('does not trigger split without 3 second hold', () => {
    const onSplit = vi.fn()
    render(<PlanetPinchSplit planet={mockPlanet} onSplit={onSplit} />)
    expect(onSplit).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// web/src/components/planet/PlanetPinchSplit.tsx
'use client'
import { useState, useRef, useCallback } from 'react'
import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { PlanetCanvas } from './PlanetCanvas'
import { useHaptic } from '@/hooks/useHaptic'
import type { Planet } from '@/lib/types'
import { STAGE_LABELS } from '@/lib/types'

interface Props {
  planet: Planet
  onSplit?: (planet: Planet) => void
}

type SplitState = 'idle' | 'stretching' | 'holding' | 'splitting' | 'snapping'

const SPLIT_HOLD_MS = 3000
const STRETCH_THRESHOLD = 120

export function PlanetPinchSplit({ planet, onSplit }: Props) {
  const [state, setState] = useState<SplitState>('idle')
  const [showUndo, setShowUndo] = useState(false)
  const [splitDone, setSplitDone] = useState(false)
  const [holdProgress, setHoldProgress] = useState(0)
  const stretchX = useMotionValue(0)
  const holdTimer = useRef<ReturnType<typeof setInterval>>()
  const haptic = useHaptic()

  const glowColor = planet.genome?.visual_dna.palette.glow ?? '#5a8aff'
  const scaleX = useTransform(stretchX, [0, 200], [1, 1.9])
  const scaleY = useTransform(stretchX, [0, 200], [1, 0.55])
  const opacity = useTransform(stretchX, [0, STRETCH_THRESHOLD], [1, 0.65])

  const startHoldCountdown = useCallback(() => {
    const start = Date.now()
    return setInterval(() => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / SPLIT_HOLD_MS, 1)
      setHoldProgress(progress)
      if (elapsed % 600 < 50) haptic.light()
      if (elapsed >= SPLIT_HOLD_MS) {
        clearInterval(holdTimer.current)
        setState('splitting')
        haptic.medium()
        setShowUndo(true)
        setTimeout(() => { setShowUndo(false); setSplitDone(true); onSplit?.(planet) }, 5000)
      }
    }, 50)
  }, [planet, haptic, onSplit])

  const handleDragStart = () => { setState('stretching'); haptic.light() }

  const handleDrag = (_: unknown, info: { offset: { x: number } }) => {
    const stretch = Math.abs(info.offset.x)
    stretchX.set(stretch)
    if (stretch > STRETCH_THRESHOLD && state === 'stretching') {
      setState('holding')
      holdTimer.current = startHoldCountdown()
    }
  }

  const handleDragEnd = () => {
    clearInterval(holdTimer.current)
    if (holdProgress < 1) {
      setState('snapping')
      setHoldProgress(0)
      haptic.snap()
      animate(stretchX, 0, {
        type: 'spring', stiffness: 900, damping: 22,
        onComplete: () => setState('idle'),
      })
    }
  }

  if (splitDone) {
    return (
      <div className="flex flex-col items-center gap-8">
        <div className="flex gap-16 items-end">
          {[0, 1].map(i => (
            <motion.div key={i}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.2, type: 'spring' }}
              className="text-5xl animate-float"
              style={{ animationDelay: `${i * 0.5}s` }}>
              ◎
            </motion.div>
          ))}
        </div>
        <p className="font-display text-blue-400/60 text-sm tracking-widest">due nebulose</p>
      </div>
    )
  }

  return (
    <div className="relative flex flex-col items-center gap-6">
      <motion.div
        drag="x"
        dragConstraints={{ left: -180, right: 180 }}
        dragElastic={0.05}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        style={{ scaleX, scaleY, opacity }}
        className="cursor-grab active:cursor-grabbing"
      >
        <PlanetCanvas planet={planet} size={160} scale={2.5} />
      </motion.div>

      {state === 'stretching' && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="font-body text-blue-600 text-xs">
          continua a tirare...
        </motion.p>
      )}

      {state === 'holding' && holdProgress < 1 && (
        <div className="flex flex-col items-center gap-2">
          <div className="w-32 h-0.5 bg-void-700 rounded-full overflow-hidden">
            <motion.div className="h-full rounded-full"
              style={{ width: `${holdProgress * 100}%`, backgroundColor: glowColor }} />
          </div>
          <p className="font-body text-blue-500 text-xs">tieni ancora...</p>
        </div>
      )}

      {showUndo && (
        <motion.button
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          onClick={() => {
            setShowUndo(false); setSplitDone(false); setState('idle')
            setHoldProgress(0); animate(stretchX, 0)
          }}
          className="font-display text-blue-400 text-sm tracking-widest
            py-2 px-5 border border-blue-800/50 rounded-xl hover:border-blue-600 transition-colors">
          ↩ annulla
        </motion.button>
      )}

      {state === 'idle' && (
        <p className="font-body text-blue-800 text-xs text-center max-w-[200px]">
          tira il pianeta per separarlo in due nebulose
        </p>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run src/__tests__/components/PlanetPinchSplit.test.tsx
git add web/src/components/planet/PlanetPinchSplit.tsx
git add web/src/__tests__/components/PlanetPinchSplit.test.tsx
git commit -m "feat: PlanetPinchSplit fidget toy with 3s hold and snap-back"
```

---

## Task 4: PlanetIntentsList + PlanetNotesList

- [ ] **Step 1: PlanetIntentsList**

```typescript
// web/src/components/planet/PlanetIntentsList.tsx
'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SurfaceSlot } from '@/components/surface/SurfaceSlot'
import type { Intent, Planet } from '@/lib/types'

interface Props {
  intents: Intent[]
  planet: Planet
  allPlanets: Planet[]
  onComplete: (id: string) => void
  onSnooze: (id: string) => void
  onMove: (intentId: string, targetPlanetId: string) => void
}

const URGENCY_LABELS = { oggi: 'oggi', settimana: 'questa settimana', indefinito: '' }

export function PlanetIntentsList({ intents, planet, allPlanets, onComplete, onSnooze, onMove }: Props) {
  const [movingIntent, setMovingIntent] = useState<string | null>(null)
  const glowColor = planet.genome?.visual_dna.palette.glow ?? '#5a8aff'
  const open = intents.filter(i => i.status === 'open')

  const byUrgency = {
    oggi: open.filter(i => i.urgency === 'oggi'),
    settimana: open.filter(i => i.urgency === 'settimana'),
    indefinito: open.filter(i => i.urgency === 'indefinito'),
  }

  if (open.length === 0) {
    return <p className="font-body text-blue-800 text-sm text-center py-8">nessun intent aperto</p>
  }

  return (
    <div className="flex flex-col gap-6">
      {(Object.entries(byUrgency) as [string, Intent[]][])
        .filter(([, items]) => items.length > 0)
        .map(([urgency, items]) => (
          <section key={urgency}>
            {URGENCY_LABELS[urgency as keyof typeof URGENCY_LABELS] && (
              <h3 className="font-display text-blue-700/60 text-xs tracking-widest uppercase mb-2 px-1">
                {URGENCY_LABELS[urgency as keyof typeof URGENCY_LABELS]}
              </h3>
            )}
            <div className="flex flex-col gap-2">
              {items.map(intent => (
                <div key={intent.id}
                  onPointerDown={() => {
                    const t = setTimeout(() => setMovingIntent(intent.id), 600)
                    document.addEventListener('pointerup', () => clearTimeout(t), { once: true })
                  }}
                  onContextMenu={e => { e.preventDefault(); setMovingIntent(intent.id) }}>
                  <SurfaceSlot
                    slot={{ layer: urgency as any, planet_id: planet.id, type: 'intent',
                      content: intent.text, intent_id: intent.id,
                      reasoning: `Creato il ${new Date(intent.created_at).toLocaleDateString('it-IT')}` }}
                    planetGlow={glowColor}
                    onComplete={() => onComplete(intent.id)}
                    onSnooze={() => onSnooze(intent.id)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}

      {/* Modal move intent */}
      <AnimatePresence>
        {movingIntent && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/80 backdrop-blur-sm z-50 flex items-end pb-8 px-4"
            onClick={() => setMovingIntent(null)}>
            <motion.div
              initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }}
              className="w-full bg-void-800 rounded-2xl p-5 border border-blue-900/30"
              onClick={e => e.stopPropagation()}>
              <p className="font-display text-blue-400/70 text-xs tracking-widest mb-4">sposta in</p>
              <div className="flex flex-col gap-2">
                {allPlanets.filter(p => p.id !== planet.id).map(p => (
                  <button key={p.id}
                    onClick={() => { onMove(movingIntent, p.id); setMovingIntent(null) }}
                    className="text-left px-4 py-3 rounded-xl border border-blue-900/20 hover:border-blue-700/40 transition-colors">
                    <span className="font-body text-blue-200 text-sm">{p.name}</span>
                    <span className="font-body text-blue-700 text-xs ml-2">{p.stage}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
```

- [ ] **Step 2: PlanetNotesList**

```typescript
// web/src/components/planet/PlanetNotesList.tsx
'use client'
import type { Note } from '@/lib/types'

interface Props { notes: Note[] }

const SOURCE_LABELS: Record<string, string> = {
  capture: 'cattura', apple_notes: 'Apple Notes',
  manual: 'manuale', paste: 'incollata',
}

export function PlanetNotesList({ notes }: Props) {
  if (notes.length === 0) {
    return <p className="font-body text-blue-800 text-sm text-center py-8">nessuna nota accumulata</p>
  }

  return (
    <div className="flex flex-col gap-2">
      {notes.map(note => (
        <div key={note.id}
          className="px-4 py-3 rounded-xl border border-blue-900/10 bg-void-800/20">
          {note.title && (
            <p className="font-display text-blue-400/70 text-xs tracking-wide mb-1">{note.title}</p>
          )}
          <p className="font-body text-blue-200/80 text-sm leading-relaxed">{note.text}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="font-body text-blue-800 text-xs">
              {note.original_date
                ? new Date(note.original_date).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })
                : new Date(note.created_at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })
              }
            </span>
            <span className="text-blue-900 text-xs">·</span>
            <span className="font-body text-blue-900 text-xs">{SOURCE_LABELS[note.source] ?? note.source}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Aggiorna SurfaceSlot per accettare planetGlow**

Il componente SurfaceSlot del Piano 3 v3 usa `planet_id` e `planetGlow`. Verifica che la prop si chiami `planetGlow` (non `creatureGlow`) — se il Piano 3 v3 usa ancora `creatureGlow`, rinominala in tutti i file surface.

```bash
# Verifica e rinomina se necessario:
grep -r "creatureGlow" web/src/ && echo "Rinominare in planetGlow"
```

- [ ] **Step 4: Commit**

```bash
git add web/src/components/planet/PlanetIntentsList.tsx
git add web/src/components/planet/PlanetNotesList.tsx
git commit -m "feat: PlanetIntentsList with move gesture, PlanetNotesList"
```

---

## Task 5: Planet Detail Page

- [ ] **Step 1: Implementazione**

```typescript
// web/src/app/planet/[id]/page.tsx
'use client'
import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { usePlanetDetail } from '@/hooks/usePlanetDetail'
import { usePlanets } from '@/hooks/usePlanets'
import { PlanetCanvas } from '@/components/planet/PlanetCanvas'
import { PlanetPinchSplit } from '@/components/planet/PlanetPinchSplit'
import { PlanetIntentsList } from '@/components/planet/PlanetIntentsList'
import { PlanetNotesList } from '@/components/planet/PlanetNotesList'
import { NavBar } from '@/components/ui/NavBar'
import { STAGE_LABELS } from '@/lib/types'
import { api } from '@/lib/api'

type Tab = 'intents' | 'note' | 'separa'

export default function PlanetDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { planet, intents, notes, isLoading, completeIntent, snoozeIntent } = usePlanetDetail(id)
  const { planets } = usePlanets()
  const [activeTab, setActiveTab] = useState<Tab>('intents')

  const glowColor = planet?.genome?.visual_dna.palette.glow ?? '#5a8aff'
  const planetType = planet?.genome?.visual_dna.planet_type ?? ''

  async function handleMoveIntent(intentId: string, targetPlanetId: string) {
    if (!planet) return
    await api.planets.moveIntent(planet.id, intentId, targetPlanetId)
  }

  if (isLoading || !planet) {
    return (
      <main className="min-h-dvh bg-void-950 flex items-center justify-center">
        <div className="text-blue-800 animate-breathe text-4xl">◎</div>
      </main>
    )
  }

  const tabs: Array<{ key: Tab; label: string; count?: number }> = [
    { key: 'intents', label: 'intents', count: intents.filter(i => i.status === 'open').length },
    { key: 'note', label: 'note', count: notes.length },
    { key: 'separa', label: 'separa' },
  ]

  const daysSinceLastNote = planet.last_note_at
    ? Math.floor((Date.now() - new Date(planet.last_note_at).getTime()) / (1000 * 60 * 60 * 24))
    : null

  return (
    <main className="min-h-dvh bg-void-950 pb-24">

      {/* Header */}
      <div className="px-6 pt-12 pb-8 flex flex-col items-center gap-4"
        style={{ '--planet-glow': glowColor } as React.CSSProperties}>
        <button onClick={() => router.back()}
          className="self-start text-blue-700 text-sm font-body hover:text-blue-500 transition-colors">
          ← sistema solare
        </button>

        {/* Pianeta animato */}
        <PlanetCanvas planet={planet} size={160} scale={2.5} />

        {/* Info pianeta */}
        <div className="text-center">
          <h1 className="font-display text-2xl text-blue-100">{planet.name}</h1>
          <p className="font-body text-blue-600 text-sm mt-1">
            {STAGE_LABELS[planet.stage]} · {notes.length} note
          </p>

          {/* Stato orbitale */}
          {planet.orbital_distance > 0.5 && (
            <p className="font-body text-blue-700/60 text-xs mt-1">
              {planet.orbital_distance > 0.85
                ? '❄️ pianeta ghiacciato'
                : '🌑 in deriva orbitale'
              }
              {daysSinceLastNote !== null && ` — ${daysSinceLastNote} giorni senza note`}
            </p>
          )}

          {/* Tipo di pianeta */}
          {planetType && (
            <p className="font-display text-blue-800/50 text-xs tracking-widest uppercase mt-1">
              {planetType.replace('_', ' ')}
            </p>
          )}
        </div>

        {/* Theme summary */}
        {planet.theme_summary && (
          <p className="font-body text-blue-600/60 text-xs text-center max-w-xs leading-relaxed italic">
            "{planet.theme_summary}"
          </p>
        )}
      </div>

      {/* Tab navigation */}
      <div className="flex border-b border-blue-900/20 px-4 mb-6">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-3 font-display text-xs tracking-widest uppercase
              transition-all duration-300 border-b-2 -mb-px
              ${activeTab === tab.key
                ? 'text-blue-300 border-blue-500'
                : 'text-blue-700 border-transparent hover:text-blue-500'}`}>
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-1.5 text-blue-600">({tab.count})</span>
            )}
          </button>
        ))}
      </div>

      {/* Contenuto tab */}
      <div className="px-4">
        <motion.div key={activeTab}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>

          {activeTab === 'intents' && (
            <PlanetIntentsList
              intents={intents}
              planet={planet}
              allPlanets={planets.filter(p => p.id !== planet.id)}
              onComplete={completeIntent}
              onSnooze={snoozeIntent}
              onMove={handleMoveIntent}
            />
          )}

          {activeTab === 'note' && (
            <PlanetNotesList notes={notes} />
          )}

          {activeTab === 'separa' && (
            <div className="flex flex-col items-center gap-6 py-8">
              <p className="font-body text-blue-600/70 text-sm text-center max-w-xs leading-relaxed">
                Tira il pianeta per separarlo in due nebulose.
                Devi tenere per 3 secondi continui.
              </p>
              <PlanetPinchSplit
                planet={planet}
                onSplit={() => router.push('/solar-system')}
              />
            </div>
          )}
        </motion.div>
      </div>

      <NavBar />
    </main>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add web/src/app/planet/
git commit -m "feat: planet detail page - intents, notes, split tabs"
```

---

## Task 6: Hook useEtereSearch

Identico al Piano 5A v2 — solo rinomina `creature` → `planet`.

- [ ] **Step 1: Test**

```typescript
// web/src/__tests__/hooks/useEtereSearch.test.ts
import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { useEtereSearch } from '@/hooks/useEtereSearch'

vi.mock('@/lib/api', () => ({
  api: {
    etere: {
      search: vi.fn().mockResolvedValue({
        results: [{
          capture_id: 'n1', planet_id: 'p1', planet_name: 'Velthar',
          content: 'nota filosofica', source: 'apple_notes',
          similarity: 0.88, created_at: new Date().toISOString(),
        }],
        count: 1,
      })
    }
  }
}))

describe('useEtereSearch', () => {
  it('searches and returns results', async () => {
    const { result } = renderHook(() => useEtereSearch())
    await act(async () => { await result.current.search('filosofia') })
    expect(result.current.results).toHaveLength(1)
    expect(result.current.results[0].planet_name).toBe('Velthar')
  })

  it('resets on reset()', async () => {
    const { result } = renderHook(() => useEtereSearch())
    await act(async () => { await result.current.search('test'); result.current.reset() })
    expect(result.current.results).toHaveLength(0)
    expect(result.current.query).toBe('')
  })
})
```

- [ ] **Step 2: Implementazione**

```typescript
// web/src/hooks/useEtereSearch.ts
import { useState, useCallback } from 'react'
import { api } from '@/lib/api'
import type { EtereSearchResult } from '@/lib/types'

export function useEtereSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<EtereSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = useCallback(async (q: string, planetId?: string) => {
    if (!q.trim()) return
    setQuery(q); setIsSearching(true); setError(null)
    try {
      const res = await api.etere.search(q, { limit: 15, planet_id: planetId })
      setResults(res.results); setSearched(true)
    } catch {
      setError("L'Etere non risponde. Riprova."); setResults([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  const reset = useCallback(() => {
    setQuery(''); setResults([]); setSearched(false); setError(null)
  }, [])

  return { query, results, isSearching, searched, error, search, reset }
}
```

- [ ] **Step 3: Test + commit**

```bash
npx vitest run src/__tests__/hooks/useEtereSearch.test.ts
git add web/src/hooks/useEtereSearch.ts web/src/__tests__/hooks/useEtereSearch.test.ts
git commit -m "feat: useEtereSearch hook v3"
```

---

## Task 7: Essenza Page

Identica al Piano 5A v2 con colori `blue` e riferimenti `planet`.

- [ ] **Step 1: EtereResult component**

```typescript
// web/src/components/essenza/EtereResult.tsx
import type { EtereSearchResult } from '@/lib/types'

interface Props { result: EtereSearchResult; index: number }

const SOURCE_LABELS: Record<string, string> = {
  capture: 'cattura', apple_notes: 'Apple Notes', manual: 'manuale',
}

export function EtereResult({ result, index }: Props) {
  const pct = Math.round(result.similarity * 100)
  const date = new Date(result.created_at).toLocaleDateString('it-IT', {
    day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="px-4 py-4 rounded-xl border border-blue-900/15 bg-void-800/20 flex flex-col gap-2"
      style={{ opacity: 1 - index * 0.06 }}>
      <p className="font-body text-blue-200/90 text-sm leading-relaxed">{result.content}</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-display text-blue-700 text-xs">{result.planet_name}</span>
          <span className="text-blue-900 text-xs">·</span>
          <span className="font-body text-blue-800 text-xs">{date}</span>
          <span className="text-blue-900 text-xs">·</span>
          <span className="font-body text-blue-900 text-xs">{SOURCE_LABELS[result.source] ?? result.source}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-12 h-0.5 bg-void-700 rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-blue-700/60" style={{ width: `${pct}%` }} />
          </div>
          <span className="font-body text-blue-800 text-xs">{pct}%</span>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Pagina Essenza**

```typescript
// web/src/app/essenza/page.tsx
'use client'
import { useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useEtereSearch } from '@/hooks/useEtereSearch'
import { EtereResult } from '@/components/essenza/EtereResult'
import { NavBar } from '@/components/ui/NavBar'

export default function EssenzaPage() {
  const { query, results, isSearching, searched, error, search, reset } = useEtereSearch()
  const inputRef = useRef<HTMLInputElement>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const v = inputRef.current?.value.trim()
    if (v) search(v)
  }

  return (
    <main className="min-h-dvh bg-void-950 flex flex-col pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/25 text-xs tracking-[0.4em] uppercase">l'etere</h1>
        <p className="font-body text-blue-700/50 text-xs mt-1">tutto ciò che hai mai catturato</p>
      </div>

      <div className="px-4">
        <form onSubmit={handleSubmit} className="relative">
          <input ref={inputRef} type="text" defaultValue={query}
            placeholder="Cerca qualcosa che hai scritto..."
            className="w-full bg-void-800/40 border border-blue-900/20 rounded-2xl
              px-5 py-4 text-blue-100 placeholder-blue-800 font-body text-base
              focus:outline-none focus:border-blue-800/40 pr-14 transition-colors"
            autoFocus />
          <button type="submit" disabled={isSearching}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-600
              hover:text-blue-400 transition-colors disabled:opacity-40 font-display text-lg">
            {isSearching ? '◌' : '◈'}
          </button>
        </form>
        {query && (
          <button onClick={reset} className="mt-2 text-blue-800 text-xs hover:text-blue-600 transition-colors px-1">
            × cancella
          </button>
        )}
      </div>

      <div className="flex-1 px-4 mt-6">
        <AnimatePresence mode="wait">
          {isSearching && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex justify-center pt-12">
              <div className="text-blue-800 animate-breathe text-3xl">◎</div>
            </motion.div>
          )}
          {error && (
            <motion.p key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="font-body text-blue-700 text-sm text-center pt-8">{error}</motion.p>
          )}
          {searched && !isSearching && results.length === 0 && (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="font-body text-blue-800 text-sm text-center pt-8">nessun ricordo trovato</motion.p>
          )}
          {results.length > 0 && (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-2">
              <p className="font-display text-blue-700/50 text-xs tracking-widest mb-2 px-1">
                {results.length} ricordi trovati
              </p>
              {results.map((r, i) => <EtereResult key={r.capture_id} result={r} index={i} />)}
            </motion.div>
          )}
          {!searched && !isSearching && (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex flex-col items-center pt-16 gap-3">
              <div className="text-5xl animate-float text-blue-900/50">◎</div>
              <p className="font-body text-blue-800/50 text-xs text-center max-w-[200px]">
                scrivi in linguaggio naturale — ogni nota importata e catturata
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <NavBar />
    </main>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add web/src/components/essenza/ web/src/app/essenza/
git commit -m "feat: Essenza page v3 - semantic search with planet references"
```

---

## Task 8: La Memoria Page

In v3 La Memoria mostra il **sistema solare storico** — com'erano i tuoi pianeti nel tempo — invece della griglia creature.

- [ ] **Step 1: Hook useMemoria v3**

```typescript
// web/src/hooks/useMemoria.ts
import { useMemo } from 'react'
import { usePlanets } from './usePlanets'
import type { MemoriaSnapshot, Planet, PlanetStage } from '@/lib/types'

const PERIODS = [
  { key: 'week',    label: 'una settimana fa', days: 7   },
  { key: 'month',   label: 'un mese fa',       days: 30  },
  { key: '3months', label: 'tre mesi fa',       days: 90  },
  { key: 'year',    label: 'un anno fa',        days: 365 },
] as const

const STAGE_THRESHOLDS: [PlanetStage, number][] = [
  ['GALASSIA', 81], ['SISTEMA', 31], ['PIANETA', 11], ['PROTO_PIANETA', 3], ['NEBULOSA', 0],
]

function estimateStageAtDate(planet: Planet, targetDate: Date): PlanetStage {
  const created = new Date(planet.created_at)
  if (targetDate < created) return 'NEBULOSA'
  const daysTotal = (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)
  const daysPast = (targetDate.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)
  const estimatedMass = Math.round(planet.mass * (daysPast / Math.max(daysTotal, 1)))
  for (const [stage, threshold] of STAGE_THRESHOLDS) {
    if (estimatedMass >= threshold) return stage
  }
  return 'NEBULOSA'
}

function estimateOrbitalDistance(planet: Planet, targetDate: Date): number {
  const created = new Date(planet.created_at)
  if (targetDate < created) return 1
  // Più lontano nel passato → distanza orbitale stimata dalla data
  const daysSinceThen = (Date.now() - targetDate.getTime()) / (1000 * 60 * 60 * 24)
  return Math.min(1, daysSinceThen / 30)
}

export function useMemoria() {
  const { planets, isLoading } = usePlanets()

  const snapshots = useMemo((): MemoriaSnapshot[] =>
    PERIODS.map(period => {
      const targetDate = new Date(Date.now() - period.days * 24 * 60 * 60 * 1000)
      const activePlanets = planets
        .filter(p => new Date(p.created_at) <= targetDate)
        .map(p => ({
          id: p.id, name: p.name,
          stage: estimateStageAtDate(p, targetDate),
          mass: Math.round(p.mass * ((targetDate.getTime() - new Date(p.created_at).getTime()) / (Date.now() - new Date(p.created_at).getTime()))),
          orbital_distance: estimateOrbitalDistance(p, targetDate),
        }))
      return { period: period.key, label: period.label, date: targetDate.toISOString(), planets: activePlanets }
    }),
    [planets]
  )

  const notesThisWeek = useMemo(() => {
    // Stima crescita settimanale della massa totale
    const current = planets.reduce((s, p) => s + p.mass, 0)
    const weekSnapshot = snapshots[0]
    const past = weekSnapshot?.planets.reduce((s, p) => s + p.mass, 0) ?? 0
    return Math.max(0, current - past)
  }, [planets, snapshots])

  return { snapshots, isLoading, planets, notesThisWeek }
}
```

- [ ] **Step 2: MemoriaTimeline v3**

```typescript
// web/src/components/memoria/MemoriaTimeline.tsx
'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { STAGE_LABELS } from '@/lib/types'
import type { MemoriaSnapshot } from '@/lib/types'

interface Props { snapshots: MemoriaSnapshot[]; currentPlanetCount: number }

export function MemoriaTimeline({ snapshots, currentPlanetCount }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <div className="relative">
      {/* Linea verticale — come un percorso orbitale */}
      <div className="absolute left-6 top-0 bottom-0 w-px bg-blue-900/25" />

      {/* Punto corrente */}
      <div className="relative flex items-start gap-5 pb-8">
        <div className="relative z-10 w-3 h-3 rounded-full bg-blue-400 mt-1.5 ml-[18px]
          ring-4 ring-void-950 shadow-[0_0_12px_rgba(96,165,250,0.5)]" />
        <div>
          <p className="font-display text-blue-300 text-sm">adesso</p>
          <p className="font-body text-blue-600 text-xs mt-0.5">
            {currentPlanetCount} {currentPlanetCount === 1 ? 'pianeta' : 'pianeti'} in orbita
          </p>
        </div>
      </div>

      {/* Snapshot storici */}
      {snapshots.map((snap) => (
        <div key={snap.period} className="relative flex items-start gap-5 pb-8">
          <div className="relative z-10 w-2.5 h-2.5 rounded-full bg-blue-800 mt-1.5 ml-[19px] ring-2 ring-void-950" />
          <div className="flex-1">
            <button onClick={() => setExpanded(expanded === snap.period ? null : snap.period)}
              className="text-left w-full">
              <p className="font-display text-blue-500 text-sm">{snap.label}</p>
              <p className="font-body text-blue-700 text-xs mt-0.5">
                {snap.planets.length > 0
                  ? `${snap.planets.length} ${snap.planets.length === 1 ? 'pianeta' : 'pianeti'}`
                  : 'nessun pianeta ancora'}
              </p>
            </button>

            <AnimatePresence>
              {expanded === snap.period && snap.planets.length > 0 && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }} className="mt-3 flex flex-col gap-2 overflow-hidden">
                  {snap.planets.map(p => (
                    <div key={p.id} className="flex items-center justify-between
                      px-3 py-2 rounded-lg border border-blue-900/10 bg-void-800/20">
                      <span className="font-body text-blue-300/80 text-xs">{p.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-blue-700 text-xs">{STAGE_LABELS[p.stage]}</span>
                        <span className="font-body text-blue-800 text-xs">· {p.mass} note</span>
                        {/* Orbita stimata */}
                        <div className="w-12 h-0.5 bg-void-700 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-700/40 rounded-full"
                            style={{ width: `${Math.round((1 - p.orbital_distance) * 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ))}

      {/* Origine */}
      <div className="relative flex items-start gap-5">
        <div className="relative z-10 w-2 h-2 rounded-full bg-blue-900 mt-2 ml-5 ring-2 ring-void-950" />
        <p className="font-body text-blue-900 text-xs mt-1.5">origine del sistema</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Pagina La Memoria**

```typescript
// web/src/app/memoria/page.tsx
'use client'
import { useMemoria } from '@/hooks/useMemoria'
import { MemoriaTimeline } from '@/components/memoria/MemoriaTimeline'
import { NavBar } from '@/components/ui/NavBar'

export default function MemoriaPage() {
  const { snapshots, isLoading, planets, notesThisWeek } = useMemoria()

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/25 text-xs tracking-[0.4em] uppercase">la memoria</h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">come si è evoluto il tuo sistema solare</p>
      </div>

      {/* Stats settimana */}
      {notesThisWeek > 0 && (
        <div className="mx-4 mb-8 px-5 py-4 rounded-2xl border border-blue-900/20 bg-void-800/20">
          <p className="font-display text-blue-400/70 text-xs tracking-widest uppercase mb-1">questa settimana</p>
          <p className="font-body text-blue-200 text-sm">{notesThisWeek} note accumulate</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center pt-12">
          <div className="text-blue-800 animate-breathe text-3xl">◎</div>
        </div>
      ) : (
        <div className="px-4">
          <MemoriaTimeline snapshots={snapshots} currentPlanetCount={planets.length} />
        </div>
      )}

      <NavBar />
    </main>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add web/src/hooks/useMemoria.ts web/src/components/memoria/
git add web/src/app/memoria/
git commit -m "feat: La Memoria v3 - solar system historical timeline"
```

---

## Task 9: Verifica finale

- [ ] **Step 1: Esegui tutti i test**

```bash
cd web && npx vitest run
# Expected: tutti verdi
```

- [ ] **Step 2: Test manuale**

```bash
npm run dev

# Verifica:
# 1. /solar-system → click su un pianeta → /planet/[id]
# 2. /planet/[id] → tab intents → swipe complete/snooze
# 3. /planet/[id] → tab note → lista note con fonte (Apple Notes / cattura)
# 4. /planet/[id] → tab separa → pinch-split fidget toy
# 5. /essenza → cerca "lavoro" → risultati con pianeta + fonte + similarità
# 6. /memoria → timeline con snapshot storici del sistema solare
```

- [ ] **Step 3: Commit finale**

```bash
git add .
git commit -m "feat: Piano 5A v3 complete - planet detail, essenza, memoria"
```
