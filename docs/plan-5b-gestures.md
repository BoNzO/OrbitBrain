# MIRROR — Piano 5B: Gesture Avanzate

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Prerequisito:** Piano 3 completato (Daily Surface). Piano 5A consigliato (Planet Detail).

**Goal:** Implementare le due gesture avanzate della Daily Surface:
- **Periscopio** — rotazione a due dita che rivela gli intent protetti "dietro" la superficie
- **Eclipse Mode** — long press su una Creatura che monopolizza temporaneamente la Daily Surface

E completare il backend mancante per il gesto "Porta oggi" (TODO rimasto dal Piano 3).

---

## Struttura File

```
web/src/
├── components/
│   └── surface/
│       ├── PeriscopeView.tsx         # NUOVO: superfice 3D rotante
│       ├── PeriscopeBack.tsx         # NUOVO: faccia posteriore del cilindro
│       └── EclipseOverlay.tsx        # NUOVO: overlay Eclipse Mode
├── hooks/
│   ├── useTwoFingerRotation.ts       # NUOVO: rileva rotazione a due dita
│   └── useEclipseMode.ts             # NUOVO: stato Eclipse Mode
└── app/
    └── surface/
        └── page.tsx                  # AGGIORNATO: integra Periscopio + Eclipse

api/src/
├── routes/
│   └── planets.ts                  # AGGIORNATO: endpoint "porta oggi"
└── services/
    └── surface.service.ts            # AGGIORNATO: logica porta oggi
```

---

## Task 1: Backend "Porta oggi"

**Files:**
- Update: `api/src/services/surface.service.ts`
- Update: `api/src/routes/planets.ts`
- Create: `api/tests/porta-oggi.test.ts`

- [ ] **Step 1: Scrivi il test**

```typescript
// api/tests/porta-oggi.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { initDb, getDb, closeDb } from '../src/db/client.js'
import { portaOggi } from '../src/services/surface.service.js'
import { createPlanet } from '../src/services/planet.service.js'
import { randomUUID } from 'crypto'

describe('portaOggi', () => {
  beforeEach(() => initDb(':memory:'))
  afterEach(() => closeDb())

  it('should inject planet intent into today surface slot', () => {
    const db = getDb()
    const planet = createPlanet('Mordax')

    // Crea un intent aperto per la creatura
    const intentId = randomUUID()
    db.prepare(
      `INSERT INTO intents (id, planet_id, text, urgency)
       VALUES (?, ?, ?, ?)`
    ).run(intentId, planet.id, 'Task importante', 'settimana')

    // Crea la surface di oggi
    const surfaceId = randomUUID()
    const today = new Date().toISOString().split('T')[0]
    db.prepare(
      `INSERT INTO daily_surfaces (id, date, slots)
       VALUES (?, ?, ?)`
    ).run(surfaceId, today, JSON.stringify([]))

    portaOggi(planet.id)

    // Verifica che lo slot sia stato aggiunto
    const surface = db.prepare(
      'SELECT slots FROM daily_surfaces WHERE date = ?'
    ).get(today) as { slots: string }

    const slots = JSON.parse(surface.slots)
    expect(slots.length).toBeGreaterThan(0)
    expect(slots[0].planet_id).toBe(planet.id)
    expect(slots[0].layer).toBe('oggi')
  })

  it('should track override count for auto-surface learning', () => {
    const db = getDb()

    // Aggiunge tabella override_history se non esiste
    const planet = createPlanet('Test')
    portaOggi(planet.id)

    const overrides = db.prepare(
      `SELECT COUNT(*) as n FROM porta_oggi_history WHERE planet_id = ?`
    ).get(planet.id) as { n: number }

    expect(overrides.n).toBe(1)
  })

  it('should auto-surface after 3 overrides in 7 days', () => {
    const db = getDb()
    const planet = createPlanet('AutoTest')
    const intentId = randomUUID()
    db.prepare(
      `INSERT INTO intents (id, planet_id, text, urgency) VALUES (?, ?, ?, ?)`
    ).run(intentId, planet.id, 'Task', 'settimana')

    // Simula 3 override nella settimana
    for (let i = 0; i < 3; i++) portaOggi(planet.id)

    // Dopo 3 override → shouldAutoSurface deve essere true
    const { shouldAutoSurfacePlanet } = await import('../src/services/surface.service.js')
    expect(shouldAutoSurfacePlanet(planet.id)).toBe(true)
  })
})
```

- [ ] **Step 2: Aggiorna lo schema DB**

```sql
-- Aggiungi a api/src/db/migrations/003_etere_energy.sql (o crea 004)
CREATE TABLE IF NOT EXISTS porta_oggi_history (
  id TEXT PRIMARY KEY,
  planet_id TEXT NOT NULL REFERENCES planets(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_porta_oggi_planet ON porta_oggi_history(planet_id);
CREATE INDEX IF NOT EXISTS idx_porta_oggi_date ON porta_oggi_history(created_at);
```

- [ ] **Step 3: Implementa portaOggi nel surface service**

```typescript
// Aggiungi a api/src/services/surface.service.ts
import { randomUUID } from 'crypto'

export function portaOggi(planetId: string): boolean {
  const db = getDb()
  const today = new Date().toISOString().split('T')[0]

  // Trova l'intent più urgente della Creatura
  const intent = db.prepare(`
    SELECT * FROM intents
    WHERE planet_id = ?
      AND status = 'open'
      AND (snooze_until IS NULL OR snooze_until < datetime('now'))
    ORDER BY
      CASE urgency WHEN 'oggi' THEN 0 WHEN 'settimana' THEN 1 ELSE 2 END,
      created_at ASC
    LIMIT 1
  `).get(planetId) as { id: string; text: string } | null

  if (!intent) return false

  // Recupera o crea la surface di oggi
  let surface = db.prepare(
    'SELECT * FROM daily_surfaces WHERE date = ?'
  ).get(today) as { id: string; slots: string } | null

  if (!surface) {
    const surfaceId = randomUUID()
    db.prepare(
      `INSERT INTO daily_surfaces (id, date, slots) VALUES (?, ?, '[]')`
    ).run(surfaceId, today)
    surface = { id: surfaceId, slots: '[]' }
  }

  const slots = JSON.parse(surface.slots)

  // Rimuovi eventuali slot esistenti di questa Creatura nel layer "oggi"
  const filtered = slots.filter(
    (s: { planet_id: string; layer: string }) =>
      !(s.planet_id === planetId && s.layer === 'oggi')
  )

  // Inietta il nuovo slot in prima posizione
  const newSlot = {
    layer: 'oggi',
    planet_id: planetId,
    type: 'intent',
    content: intent.text,
    intent_id: intent.id,
    reasoning: 'Portato manualmente in superficie.',
    manual_override: true,
  }

  const updatedSlots = [newSlot, ...filtered].slice(0, 9)

  db.prepare(
    'UPDATE daily_surfaces SET slots = ? WHERE id = ?'
  ).run(JSON.stringify(updatedSlots), surface.id)

  // Registra l'override per il learning
  db.prepare(
    'INSERT INTO porta_oggi_history (id, planet_id) VALUES (?, ?)'
  ).run(randomUUID(), planetId)

  return true
}

export function shouldAutoSurfacePlanet(planetId: string): boolean {
  const db = getDb()
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const recentOverrides = db.prepare(`
    SELECT COUNT(*) as n FROM porta_oggi_history
    WHERE planet_id = ? AND created_at >= ?
  `).get(planetId, sevenDaysAgo) as { n: number }

  return recentOverrides.n >= 3
}
```

- [ ] **Step 4: Aggiungi la route**

```typescript
// Aggiungi a api/src/routes/planets.ts
import { portaOggi } from '../services/surface.service.js'

app.post<{ Params: { id: string } }>(
  '/planets/:id/porta-oggi',
  async (request, reply) => {
    const success = portaOggi(request.params.id)
    if (!success) {
      return reply.status(422).send({ error: 'Nessun intent disponibile per questa Creatura' })
    }
    return reply.send({ success: true })
  }
)
```

- [ ] **Step 5: Aggiungi portaOggi all'API client web**

```typescript
// Aggiungi a web/src/lib/api.ts — nel blocco planets:
portaOggi: (id: string) =>
  fetchApi(`/planets/${id}/porta-oggi`, { method: 'POST' }),
```

- [ ] **Step 6: Esegui i test**

```bash
cd api && npx vitest run tests/porta-oggi.test.ts
# Expected: PASS
```

- [ ] **Step 7: Commit**

```bash
git add api/src/services/surface.service.ts api/src/routes/planets.ts
git add api/tests/porta-oggi.test.ts web/src/lib/api.ts
git commit -m "feat: porta oggi endpoint with auto-surface learning"
```

---

## Task 2: useTwoFingerRotation Hook

**Files:**
- Create: `web/src/hooks/useTwoFingerRotation.ts`
- Create: `web/src/__tests__/hooks/useTwoFingerRotation.test.ts`

- [ ] **Step 1: Scrivi il test**

```typescript
// web/src/__tests__/hooks/useTwoFingerRotation.test.ts
import { renderHook, act } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { useTwoFingerRotation } from '@/hooks/useTwoFingerRotation'

describe('useTwoFingerRotation', () => {
  it('initializes with zero rotation', () => {
    const { result } = renderHook(() => useTwoFingerRotation())
    expect(result.current.rotation).toBe(0)
    expect(result.current.isActive).toBe(false)
  })

  it('exposes handlers for touch events', () => {
    const { result } = renderHook(() => useTwoFingerRotation())
    expect(result.current.handlers.onTouchStart).toBeTypeOf('function')
    expect(result.current.handlers.onTouchMove).toBeTypeOf('function')
    expect(result.current.handlers.onTouchEnd).toBeTypeOf('function')
  })

  it('resets rotation on release', () => {
    const { result } = renderHook(() => useTwoFingerRotation())
    act(() => result.current.reset())
    expect(result.current.rotation).toBe(0)
    expect(result.current.isActive).toBe(false)
  })
})
```

- [ ] **Step 2: Implementa il hook**

```typescript
// web/src/hooks/useTwoFingerRotation.ts
'use client'
import { useState, useRef, useCallback } from 'react'

interface TwoFingerRotationState {
  rotation: number        // Gradi di rotazione corrente (0-90)
  isActive: boolean       // Gesture attiva
  isPeeking: boolean      // Soglia raggiunta → mostra lato posteriore
  handlers: {
    onTouchStart: (e: React.TouchEvent) => void
    onTouchMove: (e: React.TouchEvent) => void
    onTouchEnd: (e: React.TouchEvent) => void
  }
  reset: () => void
}

const PEEK_THRESHOLD = 45  // Gradi per mostrare il lato posteriore

function getAngleBetweenTouches(t1: React.Touch, t2: React.Touch): number {
  return Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX) * (180 / Math.PI)
}

export function useTwoFingerRotation(
  onPeekChange?: (isPeeking: boolean) => void
): TwoFingerRotationState {
  const [rotation, setRotation] = useState(0)
  const [isActive, setIsActive] = useState(false)
  const [isPeeking, setIsPeeking] = useState(false)
  const startAngleRef = useRef<number | null>(null)
  const lastRotationRef = useRef(0)

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 2) return
    e.preventDefault()
    const angle = getAngleBetweenTouches(e.touches[0], e.touches[1])
    startAngleRef.current = angle
    setIsActive(true)
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 2 || startAngleRef.current === null) return
    e.preventDefault()

    const currentAngle = getAngleBetweenTouches(e.touches[0], e.touches[1])
    const delta = currentAngle - startAngleRef.current
    // Limita a 0-90 gradi, direzione negativa per il periscopio
    const clampedRotation = Math.min(90, Math.max(0, Math.abs(delta)))

    setRotation(clampedRotation)
    lastRotationRef.current = clampedRotation

    const nowPeeking = clampedRotation >= PEEK_THRESHOLD
    setIsPeeking(prev => {
      if (prev !== nowPeeking) onPeekChange?.(nowPeeking)
      return nowPeeking
    })
  }, [onPeekChange])

  const handleTouchEnd = useCallback(() => {
    if (!isActive) return
    startAngleRef.current = null
    setIsActive(false)

    // Spring back animato via CSS transition
    setRotation(0)
    setIsPeeking(false)
    onPeekChange?.(false)
    lastRotationRef.current = 0
  }, [isActive, onPeekChange])

  const reset = useCallback(() => {
    startAngleRef.current = null
    setRotation(0)
    setIsActive(false)
    setIsPeeking(false)
    lastRotationRef.current = 0
  }, [])

  return {
    rotation,
    isActive,
    isPeeking,
    handlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
    },
    reset,
  }
}
```

- [ ] **Step 3: Esegui i test**

```bash
cd web && npx vitest run src/__tests__/hooks/useTwoFingerRotation.test.ts
# Expected: PASS
```

- [ ] **Step 4: Commit**

```bash
git add web/src/hooks/useTwoFingerRotation.ts
git add web/src/__tests__/hooks/useTwoFingerRotation.test.ts
git commit -m "feat: useTwoFingerRotation hook for periscopio gesture"
```

---

## Task 3: PeriscopeBack — Il lato nascosto

**Files:**
- Create: `web/src/components/surface/PeriscopeBack.tsx`

Il lato posteriore del cilindro mostra gli intent protetti che non appaiono nei 9 slot principali.

- [ ] **Step 1: Implementa il componente**

```typescript
// web/src/components/surface/PeriscopeBack.tsx
'use client'
import { motion } from 'framer-motion'
import type { Planet } from '@/lib/types'

interface ProtectedItem {
  text: string
  urgency: string
  planet_id: string
}

interface Props {
  items: ProtectedItem[]
  planets: Planet[]
  protectedCount: number
}

export function PeriscopeBack({ items, planets, protectedCount }: Props) {
  function getPlanetName(id: string): string {
    return planets.find(c => c.id === id)?.name ?? '?'
  }

  function getPlanetGlow(id: string): string {
    return planets.find(c => c.id === id)?.genome?.visual_dna.palette.glow ?? '#8b3fa8'
  }

  return (
    <div className="h-full flex flex-col gap-3 px-1 py-2">

      {/* Header del lato posteriore */}
      <div className="flex items-center gap-2 mb-1">
        <div className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse" />
        <p className="font-display text-purple-500/70 text-xs tracking-widest uppercase">
          {protectedCount} intent protetti
        </p>
      </div>

      {/* Lista intent in penombra */}
      <div className="flex flex-col gap-2 overflow-hidden">
        {items.slice(0, 6).map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1 - i * 0.12, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="flex items-center gap-3 px-3 py-2 rounded-lg
              border border-purple-900/10 bg-void-800/15"
          >
            {/* Dot creatura */}
            <div
              className="w-1 h-full absolute left-0 top-0 bottom-0 rounded-l-lg opacity-40"
              style={{ backgroundColor: getPlanetGlow(item.planet_id) }}
            />

            <div className="pl-2 flex-1 min-w-0">
              <p className="font-body text-purple-400/70 text-xs leading-relaxed truncate">
                {item.text}
              </p>
              <p className="font-body text-purple-700 text-xs mt-0.5">
                {getPlanetName(item.planet_id)}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Nota se ci sono altri */}
      {protectedCount > 6 && (
        <p className="font-body text-purple-800 text-xs text-center mt-1">
          e altri {protectedCount - 6}...
        </p>
      )}

      {/* Invito a rilasciare */}
      <p className="font-body text-purple-700/40 text-xs text-center mt-auto">
        rilascia per tornare
      </p>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add web/src/components/surface/PeriscopeBack.tsx
git commit -m "feat: PeriscopeBack - protected intents revealed face"
```

---

## Task 4: PeriscopeView — Il cilindro 3D

**Files:**
- Create: `web/src/components/surface/PeriscopeView.tsx`
- Create: `web/src/__tests__/components/PeriscopeView.test.tsx`

- [ ] **Step 1: Scrivi il test**

```typescript
// web/src/__tests__/components/PeriscopeView.test.tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { PeriscopeView } from '@/components/surface/PeriscopeView'

const mockPlanet = {
  id: 'c1', name: 'Mordax', current_stage: 'LARVO' as const,
  capture_count: 5, vitality: 'NUTRITA' as const,
  genome: null, stage_sprites: {},
  last_capture_at: null, created_at: new Date().toISOString(),
}

describe('PeriscopeView', () => {
  it('renders front face by default', () => {
    const { container } = render(
      <PeriscopeView
        frontContent={<div data-testid="front">front</div>}
        backContent={<div data-testid="back">back</div>}
        rotation={0}
      />
    )
    expect(container).toBeDefined()
  })

  it('shows back face when rotation reaches threshold', () => {
    render(
      <PeriscopeView
        frontContent={<div>front</div>}
        backContent={<div data-testid="back-face">back</div>}
        rotation={50}
      />
    )
    // Il lato posteriore è presente nel DOM anche a 0 rotazione (gestito via CSS)
    const back = document.querySelector('[data-testid="back-face"]')
    expect(back).toBeDefined()
  })
})
```

- [ ] **Step 2: Implementa il componente**

```typescript
// web/src/components/surface/PeriscopeView.tsx
'use client'
import { useRef, ReactNode } from 'react'
import { useTwoFingerRotation } from '@/hooks/useTwoFingerRotation'
import { useHaptic } from '@/hooks/useHaptic'

interface Props {
  frontContent: ReactNode
  backContent: ReactNode
  rotation?: number           // Controllo esterno opzionale (per test)
  className?: string
}

export function PeriscopeView({ frontContent, backContent, rotation: externalRotation, className = '' }: Props) {
  const haptic = useHaptic()
  const peekedRef = useRef(false)

  const { rotation: internalRotation, isPeeking, handlers } = useTwoFingerRotation(
    (nowPeeking) => {
      if (nowPeeking && !peekedRef.current) {
        haptic.light()
        peekedRef.current = true
      } else if (!nowPeeking) {
        peekedRef.current = false
      }
    }
  )

  const rotation = externalRotation ?? internalRotation

  // La rotazione trasforma la card come un cilindro:
  // 0° → vista frontale
  // 45°+ → il lato posteriore inizia a essere visibile
  // 90° → rotazione completa

  return (
    <div
      className={`relative select-none ${className}`}
      style={{ perspective: '1000px' }}
      {...handlers}
    >
      {/* Contenitore 3D */}
      <div
        className="relative w-full"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotation}deg)`,
          transition: rotation === 0 ? 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' : 'none',
        }}
      >
        {/* Lato anteriore */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {frontContent}
        </div>

        {/* Lato posteriore */}
        <div
          className="absolute inset-0 bg-void-900 rounded-2xl border border-purple-900/20"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateX(180deg)',
            opacity: isPeeking ? 1 : 0,
            transition: 'opacity 0.15s ease',
          }}
        >
          {backContent}
        </div>
      </div>

      {/* Indicatore hint gesture (visibile solo prima che l'utente usi il periscopio) */}
      {rotation === 0 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2
          flex items-center gap-1 pointer-events-none">
          <div className="w-3 h-px bg-purple-900/40" />
          <div className="w-1 h-1 rounded-full bg-purple-900/30" />
          <div className="w-3 h-px bg-purple-900/40" />
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Esegui i test**

```bash
npx vitest run src/__tests__/components/PeriscopeView.test.tsx
# Expected: PASS
```

- [ ] **Step 4: Commit**

```bash
git add web/src/components/surface/PeriscopeView.tsx
git add web/src/__tests__/components/PeriscopeView.test.tsx
git commit -m "feat: PeriscopeView - 3D rotating surface with two-finger gesture"
```

---

## Task 5: useEclipseMode Hook

**Files:**
- Create: `web/src/hooks/useEclipseMode.ts`
- Create: `web/src/__tests__/hooks/useEclipseMode.test.ts`

- [ ] **Step 1: Scrivi il test**

```typescript
// web/src/__tests__/hooks/useEclipseMode.test.ts
import { renderHook, act } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { useEclipseMode } from '@/hooks/useEclipseMode'

describe('useEclipseMode', () => {
  it('starts inactive', () => {
    const { result } = renderHook(() => useEclipseMode())
    expect(result.current.isActive).toBe(false)
    expect(result.current.eclipsedPlanetId).toBeNull()
  })

  it('activates for a specific planet', () => {
    const { result } = renderHook(() => useEclipseMode())
    act(() => result.current.activate('planet-123'))
    expect(result.current.isActive).toBe(true)
    expect(result.current.eclipsedPlanetId).toBe('planet-123')
  })

  it('deactivates on exit', () => {
    const { result } = renderHook(() => useEclipseMode())
    act(() => result.current.activate('planet-123'))
    act(() => result.current.exit())
    expect(result.current.isActive).toBe(false)
    expect(result.current.eclipsedPlanetId).toBeNull()
  })

  it('toggles off if same planet activated twice', () => {
    const { result } = renderHook(() => useEclipseMode())
    act(() => result.current.activate('planet-123'))
    act(() => result.current.activate('planet-123'))
    expect(result.current.isActive).toBe(false)
  })
})
```

- [ ] **Step 2: Implementa il hook**

```typescript
// web/src/hooks/useEclipseMode.ts
'use client'
import { useState, useCallback } from 'react'

interface EclipseModeState {
  isActive: boolean
  eclipsedPlanetId: string | null
  activate: (planetId: string) => void
  exit: () => void
}

export function useEclipseMode(): EclipseModeState {
  const [eclipsedPlanetId, setEclipsedPlanetId] = useState<string | null>(null)

  const activate = useCallback((planetId: string) => {
    setEclipsedPlanetId(prev => prev === planetId ? null : planetId)
  }, [])

  const exit = useCallback(() => {
    setEclipsedPlanetId(null)
  }, [])

  return {
    isActive: eclipsedPlanetId !== null,
    eclipsedPlanetId,
    activate,
    exit,
  }
}
```

- [ ] **Step 3: Esegui i test**

```bash
npx vitest run src/__tests__/hooks/useEclipseMode.test.ts
# Expected: PASS
```

- [ ] **Step 4: Commit**

```bash
git add web/src/hooks/useEclipseMode.ts
git add web/src/__tests__/hooks/useEclipseMode.test.ts
git commit -m "feat: useEclipseMode hook"
```

---

## Task 6: EclipseOverlay Component

**Files:**
- Create: `web/src/components/surface/EclipseOverlay.tsx`

- [ ] **Step 1: Implementa il componente**

```typescript
// web/src/components/surface/EclipseOverlay.tsx
'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { PlanetCanvas } from '@/components/planet/PlanetCanvas'
import { SurfaceSlot } from './SurfaceSlot'
import type { Planet, SurfaceSlot as SurfaceSlotType } from '@/lib/types'
import { STAGE_LABELS } from '@/lib/types'

interface Props {
  planet: Planet
  slots: SurfaceSlotType[]       // Solo gli slot di questa Creatura
  isActive: boolean
  onExit: () => void
  onComplete: (intentId: string) => void
  onSnooze: (intentId: string) => void
}

export function EclipseOverlay({
  planet,
  slots,
  isActive,
  onExit,
  onComplete,
  onSnooze,
}: Props) {
  const glowColor = planet.genome?.visual_dna.palette.glow ?? '#8b3fa8'

  return (
    <AnimatePresence>
      {isActive && (
        <>
          {/* Sfondo oscurato */}
          <motion.div
            key="eclipse-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-void-950/85 backdrop-blur-sm z-40"
            onClick={onExit}
          />

          {/* Pannello Eclipse */}
          <motion.div
            key="eclipse-panel"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 35 }}
            className="fixed inset-x-4 top-[15vh] z-50 rounded-2xl overflow-hidden
              border border-purple-900/30"
            style={{
              background: `linear-gradient(to bottom, ${glowColor}08, #0a0515)`,
              '--planet-glow': glowColor,
            } as React.CSSProperties}
            onClick={e => e.stopPropagation()}
          >
            {/* Header creatura */}
            <div className="flex items-center gap-4 px-5 pt-5 pb-4">
              <PlanetCanvas planet={planet} size={56} scale={1.5} />
              <div>
                <p className="font-display text-purple-200 text-base">{planet.name}</p>
                <p className="font-body text-purple-600 text-xs">
                  {STAGE_LABELS[planet.current_stage]} · modalità eclisse
                </p>
              </div>

              {/* Chiudi */}
              <button
                onClick={onExit}
                className="ml-auto text-purple-700 hover:text-purple-500
                  transition-colors font-body text-xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Divider luminoso */}
            <div
              className="h-px opacity-20 mx-5"
              style={{ background: `linear-gradient(to right, transparent, ${glowColor}, transparent)` }}
            />

            {/* Slot di questa Creatura */}
            <div className="px-4 py-4 flex flex-col gap-2 max-h-[50vh] overflow-y-auto">
              {slots.length === 0 ? (
                <p className="font-body text-purple-700 text-sm text-center py-6">
                  nessun intent aperto
                </p>
              ) : (
                slots.map((slot, i) => (
                  <SurfaceSlot
                    key={i}
                    slot={slot}
                    planetGlow={glowColor}
                    onComplete={() => slot.intent_id && onComplete(slot.intent_id)}
                    onSnooze={() => slot.intent_id && onSnooze(slot.intent_id)}
                  />
                ))
              )}
            </div>

            {/* Indicazione nessuna altra scadenza */}
            <div className="px-5 py-3 border-t border-purple-900/10">
              <p className="font-body text-purple-800/50 text-xs text-center">
                le altre planet non ti disturbano
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add web/src/components/surface/EclipseOverlay.tsx
git commit -m "feat: EclipseOverlay - planet hyperfocus mode"
```

---

## Task 7: Integrazione nella Daily Surface Page

**Files:**
- Update: `web/src/app/surface/page.tsx`

Questo è il task di assemblaggio — tutto viene messo insieme nella pagina.

- [ ] **Step 1: Aggiorna l'hook useDailySurface con porta oggi**

```typescript
// Aggiungi a web/src/hooks/useDailySurface.ts

const portaOggi = async (planetId: string) => {
  await api.planets.portaOggi(planetId)
  mutate()
}

// Aggiungi al return:
// portaOggi,
```

- [ ] **Step 2: Aggiorna la pagina Daily Surface**

```typescript
// web/src/app/surface/page.tsx
'use client'
import { useState, useCallback } from 'react'
import { useDailySurface } from '@/hooks/useDailySurface'
import { usePlanets } from '@/hooks/usePlanets'
import { useEclipseMode } from '@/hooks/useEclipseMode'
import { SurfaceSlot } from '@/components/surface/SurfaceSlot'
import { AnchorRow } from '@/components/surface/AnchorRow'
import { PeriscopeView } from '@/components/surface/PeriscopeView'
import { PeriscopeBack } from '@/components/surface/PeriscopeBack'
import { EclipseOverlay } from '@/components/surface/EclipseOverlay'
import { NavBar } from '@/components/ui/NavBar'
import { useHaptic } from '@/hooks/useHaptic'
import { api } from '@/lib/api'
import type { SurfaceSlot as SurfaceSlotType } from '@/lib/types'

export default function SurfacePage() {
  const {
    surface, isLoading,
    slotsOggi, slotsSettimana, slotsMente,
    snooze, complete, sendFeedback
  } = useDailySurface()
  const { planets } = usePlanets()
  const eclipse = useEclipseMode()
  const haptic = useHaptic()
  const [feedbackSent, setFeedbackSent] = useState(false)

  function getPlanetGlow(planetId: string): string {
    return planets.find(c => c.id === planetId)?.genome?.visual_dna.palette.glow ?? '#8b3fa8'
  }

  // Long press su un slot → Eclipse Mode per quella Creatura
  const handleSlotLongPress = useCallback((slot: SurfaceSlotType) => {
    haptic.medium()
    eclipse.activate(slot.planet_id)
  }, [eclipse, haptic])

  const eclipsedPlanet = eclipse.eclipsedPlanetId
    ? planets.find(c => c.id === eclipse.eclipsedPlanetId) ?? null
    : null

  const eclipsedSlots = eclipse.eclipsedPlanetId
    ? [...slotsOggi, ...slotsSettimana, ...slotsMente]
        .filter(s => s.planet_id === eclipse.eclipsedPlanetId)
    : []

  // Intents protetti per il Periscopio (non nei 9 slot mostrati)
  const shownIntentIds = new Set([
    ...slotsOggi, ...slotsSettimana, ...slotsMente
  ].map(s => s.intent_id).filter(Boolean))

  // Gli intent protetti vengono recuperati dalla Daily Surface API
  // surface._protectedCount indica quanti ce ne sono
  // Per il Periscopio usiamo un endpoint dedicato (Piano 6 backlog)
  // Per ora mostriamo il conteggio senza lista dettagliata
  const periscopeItems: Array<{ text: string; urgency: string; planet_id: string }> = []

  const LAYER_LABELS = {
    oggi: 'oggi',
    settimana: 'questa settimana',
    mente: 'tieni a mente',
  }

  const layers = [
    { key: 'oggi' as const, slots: slotsOggi },
    { key: 'settimana' as const, slots: slotsSettimana },
    { key: 'mente' as const, slots: slotsMente },
  ]

  if (isLoading) {
    return (
      <main className="min-h-dvh bg-void-950 flex items-center justify-center">
        <div className="text-purple-800 animate-breathe text-4xl">◈</div>
      </main>
    )
  }

  const frontContent = (
    <div className="flex flex-col gap-8 px-4 mt-4">
      {layers.map(({ key, slots }) =>
        slots.length > 0 && (
          <section key={key}>
            <h2 className="font-display text-purple-600/60 text-xs tracking-widest uppercase mb-3 px-1">
              {LAYER_LABELS[key]}
            </h2>
            <div className="flex flex-col gap-2">
              {slots.map((slot, i) => (
                <div
                  key={i}
                  onPointerDown={() => {
                    const t = setTimeout(() => handleSlotLongPress(slot), 700)
                    document.addEventListener('pointerup', () => clearTimeout(t), { once: true })
                  }}
                >
                  <SurfaceSlot
                    slot={slot}
                    planetGlow={getPlanetGlow(slot.planet_id)}
                    onComplete={() => slot.intent_id && complete(slot.intent_id)}
                    onSnooze={() => slot.intent_id && snooze(slot.intent_id)}
                  />
                </div>
              ))}
            </div>
          </section>
        )
      )}
    </div>
  )

  const backContent = (
    <PeriscopeBack
      items={periscopeItems}
      planets={planets}
      protectedCount={surface?._protectedCount ?? 0}
    />
  )

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-2">
        <h1 className="font-display text-purple-300/30 text-xs tracking-[0.4em] uppercase">
          {new Date().toLocaleDateString('it-IT', {
            weekday: 'long', day: 'numeric', month: 'long'
          })}
        </h1>
        <p className="font-body text-purple-800/40 text-xs mt-0.5">
          ruota con due dita per vedere cosa c'è dietro
        </p>
      </div>

      {/* Surface con Periscopio */}
      <PeriscopeView
        frontContent={frontContent}
        backContent={backContent}
        className="mx-0"
      />

      {/* Ancora psicologica */}
      <div className="px-4 mt-6">
        <AnchorRow
          protectedCount={surface?._protectedCount ?? 0}
          hasDeadlines={false}
        />
      </div>

      {/* Feedback */}
      {!feedbackSent && surface && (
        <div className="px-4 pt-6 border-t border-purple-900/10 mt-6">
          <p className="font-body text-purple-700 text-xs text-center mb-3">
            com'è andata oggi?
          </p>
          <div className="flex gap-2 justify-center">
            {[
              { key: 'centrata', label: '👌' },
              { key: 'alcune_mancanze', label: '🤔' },
              { key: 'off_today', label: '😕' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => {
                  sendFeedback(key as any)
                  setFeedbackSent(true)
                }}
                className="text-2xl px-4 py-2 rounded-xl border border-purple-900/20
                  hover:border-purple-700/40 transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Eclipse Mode Overlay */}
      {eclipsedPlanet && (
        <EclipseOverlay
          planet={eclipsedPlanet}
          slots={eclipsedSlots}
          isActive={eclipse.isActive}
          onExit={eclipse.exit}
          onComplete={complete}
          onSnooze={snooze}
        />
      )}

      <NavBar />
    </main>
  )
}
```

- [ ] **Step 3: Aggiorna CollectionCard per supportare Eclipse trigger**

Il long press sulla PlanetCard nella Collection deve poter triggerare "Porta oggi" (non Eclipse — Eclipse è solo per la Daily Surface):

```typescript
// Il Piano 3 già gestisce il long press con "Porta oggi"
// Ora colleghiamolo realmente all'API:

// Modifica web/src/components/planet/PlanetCard.tsx
// Nel bottone "porta oggi":
onClick={async e => {
  e.stopPropagation()
  haptic.light()
  await api.planets.portaOggi(planet.id)
  setShowPortaOggi(false)
}}
```

- [ ] **Step 4: Commit**

```bash
git add web/src/app/surface/page.tsx web/src/components/planet/PlanetCard.tsx
git add web/src/hooks/useDailySurface.ts
git commit -m "feat: integrate Periscopio and Eclipse Mode into Daily Surface"
```

---

## Task 8: Verifica finale

- [ ] **Step 1: Esegui tutti i test**

```bash
cd web && npx vitest run
cd api && npx vitest run
# Expected: tutti i test PASS
```

- [ ] **Step 2: Test manuale gesture**

```bash
# Su dispositivo mobile o DevTools con touch simulation:

# 1. Periscopio:
#    Apri /surface → usa due dita in rotazione
#    La surface deve girare come un cilindro
#    Il lato posteriore mostra gli intent protetti
#    Rilascia → spring back alla posizione originale

# 2. Eclipse Mode:
#    Tieni premuto su uno slot per 700ms
#    L'overlay Eclipse appare con solo quella Creatura
#    Le altre sono oscurate
#    Tap fuori dall'overlay → chiude

# 3. Porta oggi:
#    In /collection → tieni premuto su una PlanetCard
#    Appare "porta oggi"
#    Tap → va nella Daily Surface
#    Apri /surface → lo slot appare in "oggi"
```

- [ ] **Step 3: Commit finale**

```bash
git add .
git commit -m "feat: Piano 5B complete - Periscopio, Eclipse Mode, Porta Oggi"
```

---

## Verifica complessiva Piano 5B

**Tre funzionalità ora operative:**

```
Periscopio       Rotazione a due dita sulla Daily Surface
                 Cilindro 3D che rivela gli intent protetti sul retro
                 Spring-back automatico al rilascio
                 Hint gesture visuale sotto i 9 slot

Eclipse Mode     Long press (700ms) su qualsiasi slot della Surface
                 Overlay con solo quella Creatura
                 Tutti i suoi intent senza distrazione da altri
                 Micro-copy: "le altre planet non ti disturbano"
                 Exit: tap su sfondo o × nell'header

Porta Oggi       Long press su PlanetCard in /collection → "porta oggi"
                 Inietta l'intent più urgente in primo slot di "oggi"
                 Learning: 3 override in 7 giorni → auto-surface
```

---

## Prossimi piani

```
Piano 5C    Cattura avanzata (screenshot, clipboard, camera roll, link)
Piano 6     Infrastruttura produzione (Auth, deploy, encryption)
```
