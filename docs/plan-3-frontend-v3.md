# MIRROR v3 — Piano 3: Frontend PWA

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use `- [ ]` syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Prerequisito:** Piano 1 v3 completato.

**Differenze rispetto a Piano 3 v2:**
- `Collection` → `Sistema Solare` (layout orbitale invece di griglia)
- Aggiunta pagina `Import` (Apple Notes + file)
- `CreatureCanvas` → `PlanetCanvas` (isometrica, stessa logica)
- Terminologia aggiornata ovunque (planet, orbital_distance, stage NEBULOSA→GALASSIA)
- Cold start: nebulosa animata invece di Spora

**Stack:** Next.js 14, TypeScript, Tailwind, Framer Motion, Canvas API, SWR, next-pwa.

---

## Struttura File

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── page.tsx                     # redirect
│   │   ├── coldstart/page.tsx
│   │   ├── solar-system/page.tsx        # ← era collection
│   │   ├── surface/page.tsx
│   │   ├── capture/page.tsx
│   │   ├── planet/[id]/page.tsx
│   │   ├── essenza/page.tsx
│   │   ├── memoria/page.tsx
│   │   ├── import/page.tsx              # ← NUOVO
│   │   └── share-target/page.tsx
│   ├── components/
│   │   ├── planet/
│   │   │   ├── PlanetCanvas.tsx         # ← era CreatureCanvas
│   │   │   ├── PlanetOrbit.tsx          # ← NUOVO: orbita animata
│   │   │   ├── SolarSystem.tsx          # ← NUOVO: sistema solare home
│   │   │   ├── PlanetDetail.tsx
│   │   │   ├── PlanetIntentsList.tsx
│   │   │   └── PlanetNotesList.tsx      # ← NUOVO: lista note del pianeta
│   │   ├── surface/
│   │   │   ├── DailySurface.tsx
│   │   │   ├── SurfaceSlot.tsx
│   │   │   ├── AnchorRow.tsx
│   │   │   ├── PeriscopeView.tsx
│   │   │   ├── PeriscopeBack.tsx
│   │   │   └── EclipseOverlay.tsx
│   │   ├── capture/
│   │   │   ├── CaptureField.tsx
│   │   │   ├── VoiceCapture.tsx
│   │   │   ├── ClarificationModal.tsx
│   │   │   └── ClipboardWatcher.tsx
│   │   ├── import/                      # ← NUOVO
│   │   │   ├── ImportUploader.tsx
│   │   │   ├── ImportProgress.tsx
│   │   │   └── ProposedPlanetsReview.tsx
│   │   ├── coldstart/
│   │   │   ├── NebulaWaiting.tsx        # ← era SporaWaiting
│   │   │   └── RotatingPhrase.tsx
│   │   └── ui/
│   │       ├── NavBar.tsx
│   │       ├── HapticFeedback.ts
│   │       └── GlowBorder.tsx
│   ├── hooks/
│   │   ├── usePlanets.ts                # ← era useCreatures
│   │   ├── useDailySurface.ts
│   │   ├── useCapture.ts
│   │   ├── useVoice.ts
│   │   ├── useHaptic.ts
│   │   ├── useImport.ts                 # ← NUOVO
│   │   ├── useEtereSearch.ts
│   │   └── useMemoria.ts
│   └── lib/
│       ├── api.ts
│       ├── animator.ts
│       └── types.ts
├── public/manifest.json
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

---

## Task 1: Setup + design system

Identico al Piano 3 v2. Solo aggiornamento palette — sfondo cosmico più profondo.

- [ ] **Step 1: Setup**

```bash
cd mirror
npx create-next-app@latest web --typescript --tailwind --app --no-src-dir --import-alias "@/*"
cd web
npm install framer-motion swr next-pwa
npm install -D vitest @testing-library/react @testing-library/jest-dom @vitejs/plugin-react jsdom
```

- [ ] **Step 2: tailwind.config.ts**

```typescript
import type { Config } from 'tailwindcss'
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: { 950: '#01000a', 900: '#05020f', 800: '#0a0520', 700: '#100a30' },
        planet: {
          glow: 'var(--planet-glow, #5a8aff)',
          primary: 'var(--planet-primary, #1a3a8e)',
          accent: 'var(--planet-accent, #a0c0ff)',
        },
      },
      fontFamily: {
        display: ['var(--font-cinzel)', 'serif'],
        body: ['var(--font-dm-sans)', 'sans-serif'],
      },
      animation: {
        'orbit': 'orbit 20s linear infinite',
        'breathe': 'breathe 4s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'nebula-pulse': 'nebulaPulse 3s ease-in-out infinite',
      },
      keyframes: {
        orbit: { '0%': { transform: 'rotate(0deg) translateX(var(--orbit-r)) rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg) translateX(var(--orbit-r)) rotate(-360deg)' } },
        breathe: { '0%,100%': { transform: 'scale(1)', opacity: '0.9' }, '50%': { transform: 'scale(1.04)', opacity: '1' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        pulseGlow: { '0%,100%': { boxShadow: '0 0 20px var(--planet-glow)44' }, '50%': { boxShadow: '0 0 50px var(--planet-glow)88' } },
        nebulaPulse: { '0%,100%': { opacity: '0.4', transform: 'scale(1)' }, '50%': { opacity: '0.8', transform: 'scale(1.08)' } },
      },
    },
  },
  plugins: [],
}
export default config
```

- [ ] **Step 3: globals.css**

```css
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=DM+Sans:wght@300;400;500&display=swap');

:root {
  --font-cinzel: 'Cinzel', serif;
  --font-dm-sans: 'DM Sans', sans-serif;
  --planet-glow: #5a8aff;
  --planet-primary: #1a3a8e;
  --planet-accent: #a0c0ff;
  --bg-void: #05020f;
}

html, body {
  max-width: 100vw;
  min-height: 100dvh;
  overflow-x: hidden;
  background: radial-gradient(ellipse at 50% 0%, #0a0520 0%, #01000a 70%);
  color: #e0e8ff;
  font-family: var(--font-dm-sans);
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

/* Stelle di sfondo fisse */
body::before {
  content: '';
  position: fixed;
  inset: 0;
  background-image:
    radial-gradient(1px 1px at 20% 30%, #ffffff22, transparent),
    radial-gradient(1px 1px at 60% 15%, #ffffff18, transparent),
    radial-gradient(1px 1px at 80% 60%, #ffffff15, transparent),
    radial-gradient(1px 1px at 10% 70%, #ffffff20, transparent),
    radial-gradient(1px 1px at 45% 85%, #ffffff12, transparent);
  pointer-events: none;
  z-index: 0;
}

.glow-border-active { box-shadow: 0 0 0 2px var(--planet-glow); transition: box-shadow 0.3s ease; }
```

- [ ] **Step 4: layout.tsx + manifest**

```typescript
// web/src/app/layout.tsx
import type { Metadata, Viewport } from 'next'
import './globals.css'
export const metadata: Metadata = {
  title: 'MIRROR', description: 'Il tuo specchio cognitivo',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'MIRROR' },
}
export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, maximumScale: 1,
  userScalable: false, themeColor: '#01000a',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className="dark">
      <body className="bg-void-950 text-blue-100 font-body antialiased">
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add web/
git commit -m "feat: frontend v3 setup - cosmic dark design system"
```

---

## Task 2: Tipi e API client

- [ ] **Step 1: types.ts**

```typescript
// web/src/lib/types.ts
export type PlanetStage = 'NEBULOSA' | 'PROTO_PIANETA' | 'PIANETA' | 'SISTEMA' | 'GALASSIA'
export type OrbitalState = 'ATTIVO' | 'IN_CROCIERA' | 'IN_DERIVA' | 'GHIACCIATO' | 'RIAVVICINAMENTO'

export const STAGE_LABELS: Record<PlanetStage, string> = {
  NEBULOSA: 'Nebulosa', PROTO_PIANETA: 'Proto-Pianeta',
  PIANETA: 'Pianeta', SISTEMA: 'Sistema', GALASSIA: 'Galassia',
}

export interface PlanetPalette { primary: string; secondary: string; accent: string; glow: string }

export interface Planet {
  id: string
  name: string
  theme_summary: string | null
  stage: PlanetStage
  orbital_distance: number       // 0=vicino/attivo, 1=lontano/dormiente
  mass: number
  semantic_health: number
  color_palette: PlanetPalette | null
  genome: { visual_dna: { palette: PlanetPalette; planet_type: string; ring_system: boolean; moon_count: number } } | null
  stage_sprites: Record<string, StageSprite>
  last_note_at: string | null
  confirmed: boolean
  created_at: string
}

export interface StageSprite {
  spritesheet_url: string; anchor_url: string
  frame_count: number; frame_width: number; frame_height: number; animation_fps: number
}

export interface Note {
  id: string; planet_id: string; text: string; title: string | null
  source: string; original_date: string | null; created_at: string
}

export interface Intent {
  id: string; planet_id: string; text: string
  status: 'open' | 'done' | 'archived'; urgency: 'oggi' | 'settimana' | 'indefinito'
  snooze_until: string | null; created_at: string
}

export interface SurfaceSlot {
  layer: 'oggi' | 'settimana' | 'mente'; planet_id: string
  type: 'intent' | 'note' | 'insight'; content: string
  intent_id?: string; reasoning: string; manual_override?: boolean
}

export interface DailySurface {
  id: string; date: string; slots: SurfaceSlot[]
  feedback: string | null; generated_at: string; _protectedCount?: number
}

export interface ProposedPlanet {
  temp_id: string; suggested_name: string
  theme_summary: string; note_count: number; sample_notes: string[]
}

export interface ImportSession {
  id: string; source: string; status: string
  total_notes: number; processed_notes: number
  planets_created: number; duplicates_detected: number
  proposed_planets: ProposedPlanet[]
  error_message: string | null
  started_at: string; completed_at: string | null
}

export interface EtereSearchResult {
  capture_id: string; planet_id: string; planet_name: string
  content: string; source: string; similarity: number; created_at: string
}
```

- [ ] **Step 2: api.ts**

```typescript
// web/src/lib/api.ts
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await (window as any).Clerk?.session?.getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...options,
  })
  if (res.status === 401) { window.location.href = '/sign-in'; throw new Error('Unauthorized') }
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export const api = {
  planets: {
    list: () => fetchApi<import('./types').Planet[]>('/planets'),
    proposed: () => fetchApi<import('./types').Planet[]>('/planets/proposed'),
    get: (id: string) => fetchApi<import('./types').Planet>(`/planets/${id}`),
    confirm: (id: string) => fetchApi(`/planets/${id}/confirm`, { method: 'POST' }),
    intents: (id: string) => fetchApi<import('./types').Intent[]>(`/planets/${id}/intents`),
    notes: (id: string) => fetchApi<import('./types').Note[]>(`/planets/${id}/notes`),
    moveIntent: (planetId: string, intentId: string, targetPlanetId: string) =>
      fetchApi(`/planets/${planetId}/intents/${intentId}/move`, { method: 'PATCH', body: JSON.stringify({ planet_id: targetPlanetId }) }),
    portaOggi: (id: string) => fetchApi(`/planets/${id}/porta-oggi`, { method: 'POST' }),
  },
  surface: {
    today: () => fetchApi<import('./types').DailySurface>('/surface/today'),
    generate: () => fetchApi<import('./types').DailySurface>('/surface/generate', { method: 'POST' }),
    snooze: (intentId: string) => fetchApi(`/surface/intents/${intentId}/snooze`, { method: 'POST' }),
    complete: (intentId: string) => fetchApi(`/surface/intents/${intentId}/complete`, { method: 'POST' }),
    feedback: (surfaceId: string, feedback: string) =>
      fetchApi(`/surface/${surfaceId}/feedback`, { method: 'POST', body: JSON.stringify({ feedback }) }),
  },
  captures: {
    create: (data: { rawText: string; source: string }) =>
      fetchApi('/captures', { method: 'POST', body: JSON.stringify(data) }),
    createFromUrl: (url: string, title?: string) =>
      fetchApi('/captures/url', { method: 'POST', body: JSON.stringify({ url, title }) }),
    createFromImage: (data: { imageBase64: string; mimeType: string; source: string }) =>
      fetchApi('/captures/image', { method: 'POST', body: JSON.stringify(data) }),
  },
  import: {
    start: (content: string, source: string) =>
      fetchApi<{ session_id: string; total_notes: number }>('/import', {
        method: 'POST', body: JSON.stringify({ content, source }),
      }),
    status: (id: string) => fetchApi<import('./types').ImportSession>(`/import/${id}`),
    confirm: (id: string, confirmed: string[], rejected: string[]) =>
      fetchApi(`/import/${id}/confirm`, {
        method: 'POST', body: JSON.stringify({ confirmed_planet_ids: confirmed, rejected_planet_ids: rejected }),
      }),
  },
  etere: {
    search: (query: string, options?: { limit?: number; planet_id?: string }) =>
      fetchApi<{ results: import('./types').EtereSearchResult[]; count: number }>('/etere/search', {
        method: 'POST', body: JSON.stringify({ query, limit: options?.limit ?? 10, planet_id: options?.planet_id }),
      }),
  },
}
```

- [ ] **Step 3: NavBar aggiornata**

```typescript
// web/src/components/ui/NavBar.tsx
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { href: '/solar-system', label: '◎', title: 'Sistema Solare' },
  { href: '/capture',      label: '○', title: 'Cattura' },
  { href: '/surface',      label: '◇', title: 'Oggi' },
  { href: '/essenza',      label: '∞', title: 'Etere' },
  { href: '/import',       label: '↑', title: 'Import' },
]

export function NavBar() {
  const pathname = usePathname()
  if (['/coldstart'].some(p => pathname.startsWith(p))) return null
  return (
    <nav className="fixed bottom-0 left-0 right-0 flex justify-around items-center
      h-16 bg-void-950/90 backdrop-blur-sm border-t border-blue-900/20 z-50">
      {NAV.map(item => (
        <Link key={item.href} href={item.href} title={item.title}
          className={`text-2xl transition-all duration-300
            ${pathname.startsWith(item.href)
              ? 'text-blue-300 drop-shadow-[0_0_8px_rgba(147,197,253,0.6)]'
              : 'text-blue-900 hover:text-blue-700'}`}>
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add web/src/lib/ web/src/components/ui/NavBar.tsx
git commit -m "feat: v3 types, API client, navbar"
```

---

## Task 3: PlanetCanvas — Animator isometrico

```typescript
// web/src/lib/animator.ts
export interface AnimatorConfig {
  spritesheetUrl: string; frameCount: number
  frameWidth: number; frameHeight: number; fps: number
}

export class PlanetAnimator {
  private image: HTMLImageElement | null = null
  private currentFrame = 0; private lastFrameTime = 0; private animationId: number | null = null
  constructor(private config: AnimatorConfig) {}

  async load(): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image(); img.crossOrigin = 'anonymous'
      img.onload = () => { this.image = img; resolve() }
      img.onerror = reject; img.src = this.config.spritesheetUrl
    })
  }

  start(canvas: HTMLCanvasElement, scale = 1): void {
    const ctx = canvas.getContext('2d'); if (!ctx || !this.image) return
    const { frameWidth, frameHeight, frameCount, fps } = this.config
    canvas.width = frameWidth * scale; canvas.height = frameHeight * scale
    const interval = 1000 / fps

    const render = (ts: number) => {
      if (ts - this.lastFrameTime >= interval) {
        this.currentFrame = (this.currentFrame + 1) % frameCount
        this.lastFrameTime = ts
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(this.image!, this.currentFrame * frameWidth, 0, frameWidth, frameHeight, 0, 0, frameWidth * scale, frameHeight * scale)
      }
      this.animationId = requestAnimationFrame(render)
    }
    this.animationId = requestAnimationFrame(render)
  }

  stop(): void { if (this.animationId) { cancelAnimationFrame(this.animationId); this.animationId = null } }
}
```

```typescript
// web/src/components/planet/PlanetCanvas.tsx
'use client'
import { useEffect, useRef, useState } from 'react'
import { PlanetAnimator } from '@/lib/animator'
import type { Planet } from '@/lib/types'

interface Props { planet: Planet; size?: number; scale?: number; className?: string }

export function PlanetCanvas({ planet, size = 128, scale = 2, className = '' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animatorRef = useRef<PlanetAnimator | null>(null)
  const [loaded, setLoaded] = useState(false)

  const sprite = planet.stage_sprites[planet.stage]
  const glowColor = planet.genome?.visual_dna.palette.glow ?? '#5a8aff'
  const hasRings = planet.genome?.visual_dna.ring_system ?? false

  useEffect(() => {
    if (!sprite || !canvasRef.current) return
    const animator = new PlanetAnimator({
      spritesheetUrl: sprite.spritesheet_url,
      frameCount: sprite.frame_count, frameWidth: sprite.frame_width,
      frameHeight: sprite.frame_height, fps: sprite.animation_fps,
    })
    animator.load().then(() => { if (canvasRef.current) { animator.start(canvasRef.current, scale); setLoaded(true) } }).catch(console.error)
    animatorRef.current = animator
    return () => animator.stop()
  }, [sprite?.spritesheet_url, scale])

  // Orbita distante → pianeta meno luminoso
  const opacityByOrbit = Math.max(0.3, 1 - planet.orbital_distance * 0.6)

  return (
    <div className={`relative flex items-center justify-center ${className}`}
      style={{ width: size, height: size, '--planet-glow': glowColor } as React.CSSProperties}
      role="img" aria-label={`${planet.name} — ${planet.stage}`}>

      {/* Alone cosmico */}
      {loaded && <div className="absolute inset-0 rounded-full blur-2xl opacity-15 animate-pulse-glow" style={{ backgroundColor: glowColor }} />}

      {/* Anelli (se presenti) */}
      {loaded && hasRings && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="absolute border border-blue-400/20 rounded-full"
            style={{ width: size * 1.6, height: size * 0.25, transform: 'rotateX(75deg)' }} />
        </div>
      )}

      {/* Canvas pianeta */}
      <canvas ref={canvasRef} className="relative z-10 transition-opacity duration-700"
        style={{ opacity: loaded ? opacityByOrbit : 0, imageRendering: 'pixelated' }} />

      {/* Placeholder nebulosa */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center animate-nebula-pulse"
          style={{ color: glowColor, fontSize: size * 0.35 }}>◎</div>
      )}
    </div>
  )
}
```

- [ ] **Commit**

```bash
git add web/src/lib/animator.ts web/src/components/planet/PlanetCanvas.tsx
git commit -m "feat: PlanetCanvas - isometric planet animator"
```

---

## Task 4: Cold Start — Nebulosa

```typescript
// web/src/components/coldstart/NebulaWaiting.tsx
'use client'
import { useEffect, useRef } from 'react'

export function NebulaWaiting() {
  return (
    <div className="relative flex items-center justify-center w-48 h-48">
      <div className="absolute inset-0 rounded-full bg-blue-900/10 animate-nebula-pulse blur-3xl" />
      <div className="absolute inset-8 rounded-full bg-blue-800/8 animate-nebula-pulse [animation-delay:1s] blur-xl" />
      <div className="text-7xl animate-float text-blue-400/40" style={{ filter: 'drop-shadow(0 0 24px #5a8aff44)' }}>◎</div>
    </div>
  )
}
```

```typescript
// web/src/app/coldstart/page.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { NebulaWaiting } from '@/components/coldstart/NebulaWaiting'
import { RotatingPhrase } from '@/components/coldstart/RotatingPhrase'
import { api } from '@/lib/api'

export default function ColdStartPage() {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [firstDone, setFirstDone] = useState(false)
  const router = useRouter()

  async function handleSubmit() {
    if (!text.trim() || sending) return
    setSending(true)
    try {
      await api.captures.create({ rawText: text, source: 'text' })
      setFirstDone(true)
      setTimeout(() => router.push('/solar-system'), 2500)
    } catch { setSending(false) }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-12 px-8 bg-void-950">
      <NebulaWaiting />
      <div className="text-center min-h-[2rem]">
        {firstDone
          ? <p className="font-display text-blue-300 text-lg animate-[fadeIn_0.8s_ease]">Il sistema ha trovato un centro. Cominciamo.</p>
          : <RotatingPhrase />}
      </div>
      {!firstDone && (
        <div className="w-full max-w-sm">
          <textarea value={text} onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSubmit())}
            rows={3} autoFocus
            className="w-full bg-void-800/50 border border-blue-900/30 rounded-lg
              px-4 py-3 text-blue-100 font-body focus:outline-none focus:border-blue-700/50 resize-none" />
          {text.trim() && (
            <button onClick={handleSubmit} disabled={sending}
              className="mt-3 w-full py-3 font-display text-sm tracking-widest text-blue-300
                border border-blue-800/50 rounded-lg hover:border-blue-600/70 transition-all disabled:opacity-50">
              {sending ? '...' : 'inizia'}
            </button>
          )}
        </div>
      )}
    </main>
  )
}
```

- [ ] **Commit**

```bash
git add web/src/components/coldstart/ web/src/app/coldstart/
git commit -m "feat: coldstart - nebula waiting animation"
```

---

## Task 5: Sistema Solare (home)

Il layout orbitale mostra i pianeti in cerchi concentrici — distanza dal centro = `orbital_distance`.

- [ ] **Step 1: Hook usePlanets**

```typescript
// web/src/hooks/usePlanets.ts
import useSWR from 'swr'
import { api } from '@/lib/api'
import type { Planet } from '@/lib/types'

export function usePlanets() {
  const { data, isLoading, mutate } = useSWR<Planet[]>('/planets', () => api.planets.list(), { refreshInterval: 30_000 })
  return { planets: data ?? [], isLoading, isEmpty: !isLoading && (data?.length ?? 0) === 0, mutate }
}
```

- [ ] **Step 2: SolarSystem component**

```typescript
// web/src/components/planet/SolarSystem.tsx
'use client'
import { motion } from 'framer-motion'
import { PlanetCanvas } from './PlanetCanvas'
import type { Planet } from '@/lib/types'
import { STAGE_LABELS } from '@/lib/types'

interface Props {
  planets: Planet[]
  onPlanetClick: (planet: Planet) => void
  onPlanetLongPress: (planet: Planet) => void
}

// Calcola la posizione orbitale di ogni pianeta
function getOrbitalPosition(index: number, total: number, orbitalDistance: number) {
  // Distribuisce i pianeti su orbite concentriche
  const orbitRadius = 80 + orbitalDistance * 120 // px dal centro
  const angle = (index / Math.max(total, 1)) * 2 * Math.PI - Math.PI / 2
  return {
    x: Math.cos(angle) * orbitRadius,
    y: Math.sin(angle) * orbitRadius,
  }
}

export function SolarSystem({ planets, onPlanetClick, onPlanetLongPress }: Props) {
  const viewSize = Math.min(window?.innerWidth ?? 380, 500)
  const center = viewSize / 2

  return (
    <div className="relative" style={{ width: viewSize, height: viewSize }}>
      {/* Stella centrale (l'utente) */}
      <div className="absolute z-10 flex items-center justify-center"
        style={{ left: center - 12, top: center - 12, width: 24, height: 24 }}>
        <div className="w-3 h-3 rounded-full bg-blue-200 shadow-[0_0_20px_#a0c0ff]" />
      </div>

      {/* Orbite (cerchi tratteggiati) */}
      {[100, 160, 220].map(r => (
        <div key={r} className="absolute rounded-full border border-blue-900/15"
          style={{ left: center - r, top: center - r, width: r * 2, height: r * 2 }} />
      ))}

      {/* Pianeti */}
      {planets.map((planet, i) => {
        const pos = getOrbitalPosition(i, planets.length, planet.orbital_distance)
        const size = planet.stage === 'GALASSIA' ? 80 : planet.stage === 'SISTEMA' ? 64 : planet.stage === 'PIANETA' ? 52 : 40
        const longPressTimer = { current: undefined as NodeJS.Timeout | undefined }

        return (
          <motion.div
            key={planet.id}
            className="absolute flex flex-col items-center gap-1 cursor-pointer"
            style={{ left: center + pos.x - size / 2, top: center + pos.y - size / 2 }}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1, type: 'spring' }}
            whileTap={{ scale: 0.95 }}
            onPointerDown={() => {
              longPressTimer.current = setTimeout(() => onPlanetLongPress(planet), 700)
            }}
            onPointerUp={() => clearTimeout(longPressTimer.current)}
            onPointerLeave={() => clearTimeout(longPressTimer.current)}
            onClick={() => onPlanetClick(planet)}
          >
            <PlanetCanvas planet={planet} size={size} scale={1.5} />
            {/* Nome sotto il pianeta, solo se non troppo vicini */}
            <span className="font-display text-blue-400/70 text-xs tracking-wide whitespace-nowrap"
              style={{ fontSize: Math.max(8, size * 0.14) }}>
              {planet.name}
            </span>
          </motion.div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 3: Pagina Solar System**

```typescript
// web/src/app/solar-system/page.tsx
'use client'
import { useRouter } from 'next/navigation'
import { usePlanets } from '@/hooks/usePlanets'
import { SolarSystem } from '@/components/planet/SolarSystem'
import { NavBar } from '@/components/ui/NavBar'
import { api } from '@/lib/api'
import { useHaptic } from '@/hooks/useHaptic'
import type { Planet } from '@/lib/types'

export default function SolarSystemPage() {
  const { planets, isLoading, isEmpty } = usePlanets()
  const router = useRouter()
  const haptic = useHaptic()

  if (isEmpty && !isLoading) { router.replace('/coldstart'); return null }

  async function handleLongPress(planet: Planet) {
    haptic.medium()
    await api.planets.portaOggi(planet.id)
    router.push('/surface')
  }

  return (
    <main className="min-h-dvh bg-void-950 flex flex-col pb-20">
      <div className="px-6 pt-12 pb-2">
        <h1 className="font-display text-blue-300/25 text-xs tracking-[0.4em] uppercase">il tuo universo</h1>
        <p className="font-body text-blue-800/40 text-xs mt-0.5">tieni premuto su un pianeta per portarlo in superficie</p>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-blue-800 animate-breathe text-4xl">◎</div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <SolarSystem
            planets={planets}
            onPlanetClick={p => router.push(`/planet/${p.id}`)}
            onPlanetLongPress={handleLongPress}
          />
        </div>
      )}

      {/* Link a import se pochi pianeti */}
      {!isLoading && planets.length < 3 && (
        <div className="px-6 pb-4 text-center">
          <button onClick={() => router.push('/import')}
            className="font-body text-blue-800/50 text-xs hover:text-blue-600 transition-colors">
            Importa note da Apple Notes →
          </button>
        </div>
      )}

      <NavBar />
    </main>
  )
}
```

- [ ] **Commit**

```bash
git add web/src/hooks/usePlanets.ts web/src/components/planet/SolarSystem.tsx
git add web/src/app/solar-system/
git commit -m "feat: solar system view - orbital planet layout"
```

---

## Task 6: Import Page

- [ ] **Step 1: Hook useImport**

```typescript
// web/src/hooks/useImport.ts
import { useState, useCallback } from 'react'
import { api } from '@/lib/api'
import type { ImportSession } from '@/lib/types'

export function useImport() {
  const [session, setSession] = useState<ImportSession | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startImport = useCallback(async (content: string, source: string) => {
    setIsProcessing(true); setError(null)
    try {
      const res = await api.import.start(content, source)
      // Polling per lo stato
      const poll = setInterval(async () => {
        const s = await api.import.status(res.session_id)
        setSession(s)
        if (s.status === 'review' || s.status === 'done' || s.status === 'error') {
          clearInterval(poll); setIsProcessing(false)
        }
      }, 2000)
    } catch (err) {
      setError(String(err)); setIsProcessing(false)
    }
  }, [])

  const confirmPlanets = useCallback(async (confirmed: string[], rejected: string[]) => {
    if (!session) return
    await api.import.confirm(session.id, confirmed, rejected)
    setSession(null)
  }, [session])

  return { session, isProcessing, error, startImport, confirmPlanets }
}
```

- [ ] **Step 2: Componenti Import**

```typescript
// web/src/components/import/ImportUploader.tsx
'use client'
import { useState, useRef } from 'react'

interface Props { onContent: (content: string, source: string) => void; isProcessing: boolean }

export function ImportUploader({ onContent, isProcessing }: Props) {
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    const text = await file.text()
    const source = file.name.endsWith('.enex') ? 'apple_notes_enex'
      : file.name.endsWith('.html') ? 'html' : 'txt'
    onContent(text, source)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Drag & Drop area */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={async e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl px-6 py-10 text-center cursor-pointer transition-colors
          ${dragging ? 'border-blue-500/60 bg-blue-900/10' : 'border-blue-900/30 hover:border-blue-800/50'}`}
      >
        <div className="text-4xl text-blue-800/50 mb-3">↑</div>
        <p className="font-display text-blue-400/70 text-sm tracking-widest">Trascina il file qui</p>
        <p className="font-body text-blue-800/40 text-xs mt-2">.enex · .html · .txt</p>
        <input ref={fileRef} type="file" accept=".enex,.html,.txt" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
      </div>

      {/* Oppure incolla testo */}
      <div className="relative">
        <p className="font-body text-blue-800/40 text-xs text-center mb-2">oppure incolla direttamente</p>
        <textarea
          rows={6}
          placeholder="Incolla le tue note qui..."
          disabled={isProcessing}
          className="w-full bg-void-800/40 border border-blue-900/20 rounded-2xl px-4 py-3
            text-blue-100 font-body text-sm focus:outline-none resize-none"
          onBlur={e => { if (e.target.value.trim().length > 20) onContent(e.target.value, 'txt') }}
        />
      </div>
    </div>
  )
}
```

```typescript
// web/src/components/import/ImportProgress.tsx
'use client'
import { motion } from 'framer-motion'
import type { ImportSession } from '@/lib/types'

const STATUS_LABELS: Record<string, string> = {
  pending: 'In attesa...', parsing: 'Leggendo le note...',
  clustering: 'Il motore semantico sta analizzando il corpus...',
  review: 'Pianeti proposti — conferma la tua mappa cognitiva',
  done: 'Import completato.', error: 'Errore durante l\'import.',
}

export function ImportProgress({ session }: { session: ImportSession }) {
  const pct = session.total_notes > 0 ? Math.round((session.processed_notes / session.total_notes) * 100) : 0

  return (
    <div className="flex flex-col gap-4">
      <p className="font-body text-blue-400/70 text-sm">{STATUS_LABELS[session.status] ?? session.status}</p>
      {session.total_notes > 0 && (
        <div>
          <div className="flex justify-between text-xs text-blue-800/50 mb-1">
            <span>{session.processed_notes} / {session.total_notes} note</span>
            <span>{pct}%</span>
          </div>
          <div className="h-0.5 bg-void-700 rounded-full overflow-hidden">
            <motion.div className="h-full bg-blue-500/60 rounded-full"
              animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
          </div>
        </div>
      )}
    </div>
  )
}
```

```typescript
// web/src/components/import/ProposedPlanetsReview.tsx
'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import type { ProposedPlanet } from '@/lib/types'

interface Props { planets: ProposedPlanet[]; onConfirm: (confirmed: string[], rejected: string[]) => void }

export function ProposedPlanetsReview({ planets, onConfirm }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set(planets.map(p => p.temp_id)))

  function toggle(id: string) {
    setSelected(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="font-body text-blue-400/70 text-sm leading-relaxed">
        Il motore semantico ha identificato {planets.length} Mondi nel tuo corpus.
        Conferma quelli che vuoi aggiungere al tuo sistema solare.
      </p>

      <div className="flex flex-col gap-3">
        {planets.map((p, i) => (
          <motion.div key={p.temp_id}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={`px-4 py-4 rounded-2xl border cursor-pointer transition-all
              ${selected.has(p.temp_id)
                ? 'border-blue-600/50 bg-blue-900/20'
                : 'border-blue-900/20 bg-void-800/20 opacity-50'}`}
            onClick={() => toggle(p.temp_id)}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="font-display text-blue-200 text-sm">{p.suggested_name}</p>
              <div className="flex items-center gap-2">
                <span className="font-body text-blue-700 text-xs">{p.note_count} note</span>
                <div className={`w-4 h-4 rounded-full border transition-colors ${selected.has(p.temp_id) ? 'bg-blue-500 border-blue-400' : 'border-blue-800'}`} />
              </div>
            </div>
            <p className="font-body text-blue-600/70 text-xs leading-relaxed">{p.theme_summary}</p>
            {p.sample_notes.length > 0 && (
              <p className="font-body text-blue-800/50 text-xs mt-2 italic line-clamp-1">"{p.sample_notes[0]}"</p>
            )}
          </motion.div>
        ))}
      </div>

      <button
        onClick={() => {
          const confirmed = planets.filter(p => selected.has(p.temp_id)).map(p => p.temp_id)
          const rejected = planets.filter(p => !selected.has(p.temp_id)).map(p => p.temp_id)
          onConfirm(confirmed, rejected)
        }}
        className="w-full py-3 font-display text-sm tracking-widest text-blue-300
          border border-blue-800/50 rounded-2xl hover:border-blue-600/70 transition-all"
      >
        conferma {selected.size} pianeti →
      </button>
    </div>
  )
}
```

- [ ] **Step 3: Pagina Import**

```typescript
// web/src/app/import/page.tsx
'use client'
import { useRouter } from 'next/navigation'
import { useImport } from '@/hooks/useImport'
import { ImportUploader } from '@/components/import/ImportUploader'
import { ImportProgress } from '@/components/import/ImportProgress'
import { ProposedPlanetsReview } from '@/components/import/ProposedPlanetsReview'
import { NavBar } from '@/components/ui/NavBar'

export default function ImportPage() {
  const { session, isProcessing, error, startImport, confirmPlanets } = useImport()
  const router = useRouter()

  async function handleConfirm(confirmed: string[], rejected: string[]) {
    await confirmPlanets(confirmed, rejected)
    router.push('/solar-system')
  }

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">import</h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">
          Porta qui la tua storia cognitiva da Apple Notes
        </p>
      </div>

      <div className="px-4">
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl border border-red-900/30 bg-red-900/10">
            <p className="font-body text-red-400 text-sm">{error}</p>
          </div>
        )}

        {!session && !isProcessing && (
          <>
            <ImportUploader onContent={startImport} isProcessing={isProcessing} />
            <div className="mt-8 px-4 py-4 rounded-xl border border-blue-900/10 bg-void-800/20">
              <p className="font-display text-blue-700/50 text-xs tracking-widest uppercase mb-2">Come esportare da Apple Notes</p>
              <ol className="font-body text-blue-800/50 text-xs space-y-1">
                <li>1. Apri Apple Notes su Mac</li>
                <li>2. Seleziona le note da esportare (⌘A per tutte)</li>
                <li>3. File → Esporta come PDF... oppure copia il testo</li>
                <li>4. Oppure: File → Esporta → seleziona formato .enex</li>
              </ol>
            </div>
          </>
        )}

        {(isProcessing || session) && session?.status !== 'review' && session?.status !== 'done' && (
          <ImportProgress session={session!} />
        )}

        {session?.status === 'review' && session.proposed_planets.length > 0 && (
          <ProposedPlanetsReview planets={session.proposed_planets} onConfirm={handleConfirm} />
        )}

        {session?.status === 'done' && (
          <div className="text-center py-8">
            <p className="font-display text-blue-300 text-sm">Il tuo universo è stato aggiornato.</p>
            <button onClick={() => router.push('/solar-system')}
              className="mt-4 font-body text-blue-600 text-xs hover:text-blue-400 transition-colors">
              vai al sistema solare →
            </button>
          </div>
        )}
      </div>

      <NavBar />
    </main>
  )
}
```

- [ ] **Commit**

```bash
git add web/src/hooks/useImport.ts web/src/components/import/
git add web/src/app/import/
git commit -m "feat: import page - Apple Notes enex/txt upload with planet review"
```

---

## Task 7: Capture, Surface, Daily Surface

Identici al Piano 3 v2 con `planet` al posto di `creature`. Nomi aggiornati, logica invariata.

- [ ] **Step 1: Hook useCapture, useVoice, useHaptic**

Copia dai rispettivi file del Piano 3 v2 — nessuna modifica necessaria.

- [ ] **Step 2: Pagina Capture**

Copia da Piano 3 v2 — aggiorna solo i colori (`purple` → `blue` per il tema cosmico) e il testo del placeholder.

```bash
# Colori da aggiornare in tutti i componenti surface/capture:
# text-purple-* → text-blue-*
# border-purple-* → border-blue-*
# bg-purple-* → bg-blue-*
```

- [ ] **Step 3: Surface page**

Copia da Piano 3 v2 `surface/page.tsx` — aggiorna riferimenti `creature_id` → `planet_id`, colori `purple` → `blue`.

- [ ] **Step 4: Hook useDailySurface**

Copia da Piano 3 v2 — nessuna modifica logica, solo rinominare `creature_id` → `planet_id` nelle letture degli slot.

- [ ] **Step 5: SurfaceSlot, AnchorRow**

Copia da Piano 3 v2 — aggiorna solo colori e riferimenti.

- [ ] **Step 6: Commit**

```bash
git add web/src/app/capture/ web/src/app/surface/
git add web/src/hooks/useCapture.ts web/src/hooks/useDailySurface.ts
git add web/src/components/surface/ web/src/components/capture/
git commit -m "feat: capture and surface pages v3 - planet references"
```

---

## Task 8: PWA manifest e build finale

- [ ] **Step 1: manifest.json aggiornato**

```json
{
  "name": "MIRROR", "short_name": "MIRROR",
  "description": "Il tuo sistema solare cognitivo",
  "start_url": "/", "display": "standalone",
  "background_color": "#01000a", "theme_color": "#01000a",
  "orientation": "portrait",
  "share_target": {
    "action": "/share-target", "method": "POST", "enctype": "multipart/form-data",
    "params": { "title": "title", "text": "text", "url": "url" }
  },
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

- [ ] **Step 2: Root page redirect**

```typescript
// web/src/app/page.tsx
import { redirect } from 'next/navigation'
export default function HomePage() { redirect('/solar-system') }
```

- [ ] **Step 3: next.config.ts**

```typescript
import type { NextConfig } from 'next'
const withPWA = require('next-pwa')({ dest: 'public', register: true, skipWaiting: true, disable: process.env.NODE_ENV === 'development' })
const nextConfig: NextConfig = {
  output: 'standalone',
  images: { remotePatterns: [{ protocol: 'https', hostname: '*.r2.dev' }, { protocol: 'https', hostname: '*.r2.cloudflarestorage.com' }] },
}
export default withPWA(nextConfig)
```

- [ ] **Step 4: Test e build**

```bash
cd web && npx vitest run
npm run build
npm run start
# Verifica: http://localhost:3000 → /solar-system con sistema solare animato
```

- [ ] **Step 5: Commit finale**

```bash
git add web/
git commit -m "feat: Piano 3 v3 complete - solar system PWA with import"
```
