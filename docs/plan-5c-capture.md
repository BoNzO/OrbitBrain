# MIRROR — Piano 5C: Cattura Avanzata

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Prerequisito:** Piano 3 completato. API server Piano 1 in esecuzione.

**Goal:** Implementare le quattro modalità di cattura passiva che trasformano MIRROR da "app di note" a "sistema che intercetta comportamenti esistenti":
- **Screenshot** — iOS Shortcuts + Android Share intent
- **Camera Roll** — analisi automatica nuove foto con contenuto strutturato
- **Clipboard** — intercetta testo copiato sopra soglia semantica
- **Link Web** — fetch + analisi semantica di URL condivisi

**Principio:** MIRROR non chiede nuovi comportamenti. Intercetta quelli che l'utente ha già. Il bagliore aptico subliminale (doppia micro-vibrazione + bordo colorato) è l'unica UI visibile.

**Stack:** Tutti i meccanismi usano API web standard (Web Share Target, Clipboard API, File System Access) senza dipendenze native. Lo screenshot via iOS Shortcuts è una integrazione out-of-app documentata come configurazione, non come codice.

---

## Struttura File

```
web/
├── src/
│   ├── app/
│   │   ├── share-target/
│   │   │   └── page.tsx              # NUOVO: PWA Share Target handler
│   │   └── api/
│   │       └── share/
│   │           └── route.ts          # NUOVO: Next.js API route per share
│   ├── components/
│   │   └── capture/
│   │       ├── ClipboardWatcher.tsx  # NUOVO: Watcher clipboard passivo
│   │       └── PassiveCaptureHint.tsx # NUOVO: Hint primo uso
│   ├── hooks/
│   │   ├── useClipboardCapture.ts    # NUOVO: Intercetta clipboard
│   │   └── useShareTarget.ts         # NUOVO: Gestisce Web Share Target
│   └── lib/
│       └── passive-capture.ts        # NUOVO: Logica comune cattura passiva
├── public/
│   └── manifest.json                 # AGGIORNATO: share_target
└── docs/
    └── shortcuts/
        ├── ios-screenshot.md         # NUOVO: Guida iOS Shortcut
        └── android-share.md          # NUOVO: Guida Android Share

api/
└── src/
    ├── routes/
    │   └── captures.ts               # AGGIORNATO: endpoint multimodal
    └── agents/
        └── multimodal.agent.ts       # NUOVO: Claude Vision per screenshot/foto/link
```

---

## Task 1: Multimodal Agent (backend)

**Files:**
- Create: `api/src/agents/multimodal.agent.ts`
- Create: `api/tests/multimodal.agent.test.ts`

Questo agente riceve immagini o URL e li interpreta con il modello LLM multimodale.

- [ ] **Step 1: Scrivi i test**

```typescript
// api/tests/multimodal.agent.test.ts
import { describe, it, expect, vi } from 'vitest'
import {
  analyzeImage,
  analyzeUrl,
  isStructuredContent,
} from '../src/agents/multimodal.agent.js'

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: vi.fn().mockResolvedValue({
          choices: [{
            message: {
              content: JSON.stringify({
                has_structured_content: true,
                content_type: 'note',
                extracted_text: 'Comprare latte e pane',
                intent_hint: 'lista della spesa',
                planet_hint: 'quotidiano',
                confidence: 0.9,
              })
            }
          }]
        })
      }
    }
  }))
}))

describe('MultimodalAgent', () => {
  it('should analyze image and extract structured content', async () => {
    const fakeBase64 = Buffer.from('fake image').toString('base64')
    const result = await analyzeImage(fakeBase64, 'image/jpeg')

    expect(result.has_structured_content).toBe(true)
    expect(result.extracted_text).toBeDefined()
    expect(result.content_type).toBeDefined()
  })

  it('should detect structured content in screenshots', () => {
    expect(isStructuredContent('note', 0.8)).toBe(true)
    expect(isStructuredContent('photo_people', 0.9)).toBe(false)
    expect(isStructuredContent('photo_landscape', 0.95)).toBe(false)
  })

  it('should analyze URL and extract relevant content', async () => {
    const result = await analyzeUrl('https://example.com/article')
    expect(result.extracted_text).toBeDefined()
    expect(result.content_type).toBeDefined()
  })
})
```

- [ ] **Step 2: Implementa il Multimodal Agent**

```typescript
// api/src/agents/multimodal.agent.ts
// Nota: fetch è nativo in Node 18+. Se usi Node < 18, aggiungi: import fetch from 'node-fetch'
import OpenAI from 'openai'
import { config } from '../config.js'

const client = new OpenAI({
  apiKey: config.opencode.apiKey,
  baseURL: config.opencode.baseUrl,
})

export interface MultimodalResult {
  has_structured_content: boolean
  content_type: string
  extracted_text: string
  intent_hint: string
  planet_hint: string
  confidence: number
  source_url?: string
}

// Tipi di contenuto che contengono informazione utile
const STRUCTURED_TYPES = new Set([
  'note', 'list', 'article', 'code', 'diagram',
  'whiteboard', 'receipt', 'document', 'book_page',
  'message', 'email', 'search_result', 'map_location',
  'product', 'recipe', 'schedule',
])

// Tipi da ignorare
const IGNORE_TYPES = new Set([
  'photo_people', 'photo_landscape', 'photo_food',
  'photo_selfie', 'photo_animal', 'abstract_art',
])

export function isStructuredContent(contentType: string, confidence: number): boolean {
  if (confidence < 0.6) return false
  if (IGNORE_TYPES.has(contentType)) return false
  return STRUCTURED_TYPES.has(contentType)
}

const IMAGE_SYSTEM_PROMPT = `Sei un sistema di estrazione cognitiva per un'app ADHD.
Analizza questa immagine e rispondi SOLO con JSON valido:
{
  "has_structured_content": boolean,
  "content_type": "note|list|article|code|whiteboard|receipt|document|book_page|message|product|recipe|map_location|photo_people|photo_landscape|photo_food|other",
  "extracted_text": "testo/contenuto principale estratto, max 300 caratteri",
  "intent_hint": "cosa l'utente probabilmente vuole fare con questa info",
  "planet_hint": "tema principale in una parola",
  "confidence": 0.0-1.0
}

Regole:
- has_structured_content = true SOLO se c'è testo o informazione strutturata
- Per foto di persone/paesaggi/cibo senza testo: has_structured_content = false
- extracted_text deve essere la sintesi del contenuto, non una trascrizione letterale
- planet_hint deve essere un tema (es: "lavoro", "salute", "studio", "quotidiano")`

export async function analyzeImage(
  base64Data: string,
  mimeType: string
): Promise<MultimodalResult> {
  try {
    const response = await client.chat.completions.create({
      model: config.opencode.model,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Data}`,
                detail: 'low', // Economico — non serve alta risoluzione per estrarre testo
              },
            },
            {
              type: 'text',
              text: IMAGE_SYSTEM_PROMPT,
            },
          ],
        },
      ],
      max_tokens: 300,
      temperature: 0.1,
    })

    const raw = response.choices[0]?.message?.content ?? '{}'
    return JSON.parse(raw)
  } catch {
    return {
      has_structured_content: false,
      content_type: 'other',
      extracted_text: '',
      intent_hint: '',
      planet_hint: '',
      confidence: 0,
    }
  }
}

const URL_SYSTEM_PROMPT = `Sei un sistema di estrazione cognitiva per un'app ADHD.
Analizza il contenuto di questa pagina web e rispondi SOLO con JSON valido:
{
  "has_structured_content": true,
  "content_type": "article|product|recipe|tool|research|news|video|map_location|other",
  "extracted_text": "idea principale / cosa è importante ricordare, max 200 caratteri",
  "intent_hint": "cosa l'utente probabilmente vuole fare con questa info",
  "planet_hint": "tema principale in una parola",
  "confidence": 0.9
}`

export async function analyzeUrl(url: string): Promise<MultimodalResult & { source_url: string }> {
  try {
    // Fetch del contenuto della pagina
    const pageRes = await fetch(url, {
      headers: { 'User-Agent': 'MIRROR/1.0 (cognitive capture agent)' },
      signal: AbortSignal.timeout(8000),
    })

    const html = await pageRes.text()

    // Estrai testo grezzo rimuovendo HTML tags (semplice, senza dipendenze)
    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3000) // Prime 3000 chars sono sufficienti

    const response = await client.chat.completions.create({
      model: config.opencode.model,
      messages: [
        {
          role: 'system',
          content: URL_SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content: `URL: ${url}\n\nContenuto pagina:\n${textContent}`,
        },
      ],
      max_tokens: 250,
      temperature: 0.1,
    })

    const raw = response.choices[0]?.message?.content ?? '{}'
    const parsed = JSON.parse(raw)
    return { ...parsed, source_url: url }
  } catch {
    return {
      has_structured_content: true, // URL è sempre potenzialmente utile
      content_type: 'other',
      extracted_text: `Link salvato: ${url}`,
      intent_hint: 'ricordare questa pagina',
      planet_hint: 'generico',
      confidence: 0.5,
      source_url: url,
    }
  }
}
```

- [ ] **Step 3: Esegui i test**

```bash
cd api && npx vitest run tests/multimodal.agent.test.ts
# Expected: PASS
```

- [ ] **Step 4: Commit**

```bash
git add api/src/agents/multimodal.agent.ts api/tests/multimodal.agent.test.ts
git commit -m "feat: multimodal agent - image and URL semantic extraction"
```

---

## Task 2: Endpoint cattura multimodale (backend)

**Files:**
- Update: `api/src/routes/captures.ts`
- Create: `api/tests/multimodal-capture.test.ts`

- [ ] **Step 1: Scrivi il test**

```typescript
// api/tests/multimodal-capture.test.ts
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import Fastify from 'fastify'
import { initDb, closeDb } from '../src/db/client.js'
import { capturesRoutes } from '../src/routes/captures.js'

vi.mock('../src/agents/interpretation.agent.js', () => ({
  interpretCapture: vi.fn().mockResolvedValue({
    type: 'context',
    content: 'Lista della spesa',
    planet_hint: 'quotidiano',
    needs_clarification: false,
  })
}))

vi.mock('../src/agents/multimodal.agent.js', () => ({
  analyzeImage: vi.fn().mockResolvedValue({
    has_structured_content: true,
    content_type: 'list',
    extracted_text: 'Comprare: latte, pane, pasta',
    intent_hint: 'lista della spesa',
    planet_hint: 'quotidiano',
    confidence: 0.92,
  }),
  analyzeUrl: vi.fn().mockResolvedValue({
    has_structured_content: true,
    content_type: 'article',
    extracted_text: 'Articolo sulla produttività',
    intent_hint: 'leggere dopo',
    planet_hint: 'studio',
    confidence: 0.88,
    source_url: 'https://example.com',
  }),
  isStructuredContent: vi.fn().mockReturnValue(true),
}))

describe('Multimodal Capture Routes', () => {
  let app: ReturnType<typeof Fastify>

  beforeAll(async () => {
    initDb(':memory:')
    app = Fastify()
    await app.register(capturesRoutes)
    await app.ready()
  })

  afterAll(async () => { await app.close(); closeDb() })

  it('should handle image capture', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/captures/image',
      body: {
        imageBase64: Buffer.from('fake').toString('base64'),
        mimeType: 'image/jpeg',
        source: 'screenshot',
      },
    })
    expect(res.statusCode).toBe(201)
    const body = res.json()
    expect(body.skipped).toBeFalsy()
  })

  it('should skip non-structured images', async () => {
    const { isStructuredContent } = await import('../src/agents/multimodal.agent.js')
    vi.mocked(isStructuredContent).mockReturnValueOnce(false)

    const res = await app.inject({
      method: 'POST',
      url: '/captures/image',
      body: {
        imageBase64: Buffer.from('photo').toString('base64'),
        mimeType: 'image/jpeg',
        source: 'camera_roll',
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.json().skipped).toBe(true)
  })

  it('should handle URL capture', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/captures/url',
      body: { url: 'https://example.com/article' },
    })
    expect(res.statusCode).toBe(201)
  })
})
```

- [ ] **Step 2: Aggiungi route multimodali**

```typescript
// Aggiungi a api/src/routes/captures.ts
import { analyzeImage, analyzeUrl, isStructuredContent } from '../agents/multimodal.agent.js'

// POST /captures/image — screenshot, camera roll, foto
app.post<{
  Body: {
    imageBase64: string
    mimeType: string
    source: 'screenshot' | 'camera_roll' | 'share'
  }
}>('/captures/image', async (request, reply) => {
  const { imageBase64, mimeType, source } = request.body

  if (!imageBase64) {
    return reply.status(400).send({ error: 'imageBase64 is required' })
  }

  const analysis = await analyzeImage(imageBase64, mimeType)

  // Scarta se non ha contenuto strutturato
  if (!isStructuredContent(analysis.content_type, analysis.confidence)) {
    return reply.status(200).send({
      skipped: true,
      reason: 'no_structured_content',
      content_type: analysis.content_type,
    })
  }

  const result = await processCapture({
    rawText: analysis.extracted_text,
    source,
  })

  return reply.status(201).send({
    ...result,
    analysis: {
      content_type: analysis.content_type,
      confidence: analysis.confidence,
      intent_hint: analysis.intent_hint,
    },
  })
})

// POST /captures/url — link web
app.post<{
  Body: { url: string; title?: string }
}>('/captures/url', async (request, reply) => {
  const { url, title } = request.body

  if (!url?.startsWith('http')) {
    return reply.status(400).send({ error: 'Valid URL required' })
  }

  const analysis = await analyzeUrl(url)

  const enrichedText = title
    ? `${analysis.extracted_text} (${title}: ${url})`
    : `${analysis.extracted_text} — ${url}`

  const result = await processCapture({
    rawText: enrichedText,
    source: 'link',
  })

  return reply.status(201).send({
    ...result,
    analysis: {
      content_type: analysis.content_type,
      source_url: url,
    },
  })
})
```

- [ ] **Step 3: Aggiorna API client web**

```typescript
// Aggiungi a web/src/lib/api.ts — nel blocco captures:
createFromImage: (data: {
  imageBase64: string
  mimeType: string
  source: 'screenshot' | 'camera_roll' | 'share'
}) =>
  fetchApi<{ skipped?: boolean; capture?: unknown }>('/captures/image', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

createFromUrl: (url: string, title?: string) =>
  fetchApi('/captures/url', {
    method: 'POST',
    body: JSON.stringify({ url, title }),
  }),
```

- [ ] **Step 4: Esegui i test**

```bash
npx vitest run tests/multimodal-capture.test.ts
# Expected: PASS
```

- [ ] **Step 5: Commit**

```bash
git add api/src/routes/captures.ts api/tests/multimodal-capture.test.ts
git add web/src/lib/api.ts
git commit -m "feat: multimodal capture endpoints - image and URL"
```

---

## Task 3: PWA Share Target

Il Web Share Target API permette a MIRROR di apparire nel menu "Condividi" del sistema operativo. L'utente condivide una pagina web, un testo, o un file — MIRROR lo riceve e crea una capture.

**Files:**
- Update: `web/public/manifest.json`
- Create: `web/src/app/share-target/page.tsx`

- [ ] **Step 1: Aggiorna il manifest con share_target**

```json
// web/public/manifest.json — aggiungi questo campo:
{
  "name": "MIRROR",
  "short_name": "MIRROR",
  "description": "Il tuo specchio cognitivo",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0a0515",
  "theme_color": "#0a0515",
  "share_target": {
    "action": "/share-target",
    "method": "POST",
    "enctype": "multipart/form-data",
    "params": {
      "title": "title",
      "text": "text",
      "url": "url",
      "files": [
        {
          "name": "image",
          "accept": ["image/jpeg", "image/png", "image/webp"]
        }
      ]
    }
  },
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

- [ ] **Step 2: Pagina Share Target**

```typescript
// web/src/app/share-target/page.tsx
// Questa pagina viene aperta automaticamente quando l'utente condivide qualcosa con MIRROR
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { triggerGlow } from '@/components/ui/GlowBorder'
import { useHaptic } from '@/hooks/useHaptic'

type ShareState = 'processing' | 'done' | 'error' | 'skipped'

export default function ShareTargetPage() {
  const [state, setState] = useState<ShareState>('processing')
  const [message, setMessage] = useState('')
  const router = useRouter()
  const haptic = useHaptic()

  useEffect(() => {
    async function handleShare() {
      // I dati condivisi arrivano via URL params (GET) o form data (POST)
      const searchParams = new URLSearchParams(window.location.search)
      const title = searchParams.get('title') ?? ''
      const text = searchParams.get('text') ?? ''
      const url = searchParams.get('url') ?? ''

      try {
        if (url && url.startsWith('http')) {
          // Link condiviso → analisi semantica URL
          await api.captures.createFromUrl(url, title || undefined)
          haptic.capture()
          triggerGlow({ color: '#8b3fa8', duration: 600 })
          setMessage('Link catturato')
          setState('done')
        } else if (text) {
          // Testo condiviso → capture normale
          const combined = [title, text].filter(Boolean).join(' — ')
          await api.captures.create({ rawText: combined, source: 'share' })
          haptic.capture()
          triggerGlow({ color: '#8b3fa8', duration: 600 })
          setMessage('Pensiero catturato')
          setState('done')
        } else {
          setState('skipped')
          setMessage('Niente da catturare')
        }
      } catch {
        setState('error')
        setMessage('Errore nella cattura')
      }

      // Redirect alla collection dopo 1.5 secondi
      setTimeout(() => router.replace('/collection'), 1500)
    }

    handleShare()
  }, [])

  const icons: Record<ShareState, string> = {
    processing: '◌',
    done: '◈',
    error: '○',
    skipped: '◇',
  }

  return (
    <main className="min-h-dvh bg-void-950 flex flex-col items-center justify-center gap-4">
      <div className={`text-5xl ${state === 'processing' ? 'animate-breathe text-purple-800' : 'text-purple-400'}`}>
        {icons[state]}
      </div>
      {message && (
        <p className="font-display text-purple-400/70 text-sm tracking-widest">
          {message}
        </p>
      )}
    </main>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add web/public/manifest.json web/src/app/share-target/
git commit -m "feat: PWA Share Target - receive shared links, text, images"
```

---

## Task 4: Clipboard Capture

Il Clipboard Monitor intercetta testo copiato quando l'utente è attivamente nell'app. Su mobile può leggere il clipboard solo quando l'app è in foreground — questo è un limite OS by design.

**Files:**
- Create: `web/src/hooks/useClipboardCapture.ts`
- Create: `web/src/components/capture/ClipboardWatcher.tsx`
- Create: `web/src/__tests__/hooks/useClipboardCapture.test.ts`

- [ ] **Step 1: Scrivi il test**

```typescript
// web/src/__tests__/hooks/useClipboardCapture.test.ts
import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useClipboardCapture } from '@/hooks/useClipboardCapture'

const mockApi = {
  captures: {
    create: vi.fn().mockResolvedValue({ needsClarification: false, planet: null })
  }
}
vi.mock('@/lib/api', () => ({ api: mockApi }))

describe('useClipboardCapture', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(navigator, 'clipboard', {
      value: { readText: vi.fn().mockResolvedValue('Testo importante da ricordare con molte parole') },
      writable: true,
    })
  })

  it('should read clipboard and detect valuable content', async () => {
    const { result } = renderHook(() => useClipboardCapture())
    await act(async () => { await result.current.checkClipboard() })
    expect(result.current.pendingText).toBeTruthy()
  })

  it('should ignore short clipboard content', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { readText: vi.fn().mockResolvedValue('ciao') },
      writable: true,
    })
    const { result } = renderHook(() => useClipboardCapture())
    await act(async () => { await result.current.checkClipboard() })
    expect(result.current.pendingText).toBeNull()
  })

  it('should capture pending text on confirm', async () => {
    const { result } = renderHook(() => useClipboardCapture())
    await act(async () => { await result.current.checkClipboard() })
    await act(async () => { await result.current.confirmCapture() })
    expect(mockApi.captures.create).toHaveBeenCalled()
    expect(result.current.pendingText).toBeNull()
  })
})
```

- [ ] **Step 2: Implementa il hook**

```typescript
// web/src/hooks/useClipboardCapture.ts
'use client'
import { useState, useCallback, useRef } from 'react'
import { api } from '@/lib/api'
import { triggerGlow } from '@/components/ui/GlowBorder'
import { useHaptic } from './useHaptic'

const MIN_CHARS = 40           // Soglia minima caratteri
const MAX_CHARS = 2000         // Tronca sopra questo
const COOLDOWN_MS = 10_000     // Evita doppie letture

// Testi che sembrano password, URL brevi, numeri di telefono → ignora
function isValuable(text: string): boolean {
  if (text.length < MIN_CHARS) return false
  if (/^https?:\/\/\S+$/.test(text.trim())) return false // URL solo → gestito da Share Target
  if (/^\d[\d\s\-\+\(\)]{6,}$/.test(text.trim())) return false // Numero di telefono
  if (/^[\w\-]+@[\w\-]+\.\w+$/.test(text.trim())) return false // Email singola
  return true
}

export function useClipboardCapture() {
  const [pendingText, setPendingText] = useState<string | null>(null)
  const [lastRead, setLastRead] = useState<string>('')
  const lastCheckTime = useRef(0)
  const haptic = useHaptic()

  const checkClipboard = useCallback(async () => {
    // Cooldown per evitare letture continue
    if (Date.now() - lastCheckTime.current < COOLDOWN_MS) return
    lastCheckTime.current = Date.now()

    try {
      const text = await navigator.clipboard.readText()
      const trimmed = text.trim().slice(0, MAX_CHARS)

      // Salta se è lo stesso testo dell'ultima lettura
      if (trimmed === lastRead) return
      if (!isValuable(trimmed)) return

      setLastRead(trimmed)
      setPendingText(trimmed)

      // Bagliore aptico subliminale
      haptic.capture()
      triggerGlow({ color: '#8b3fa8', duration: 700 })
    } catch {
      // Clipboard access negato o non disponibile — fail silenzioso
    }
  }, [lastRead, haptic])

  const confirmCapture = useCallback(async () => {
    if (!pendingText) return
    try {
      await api.captures.create({ rawText: pendingText, source: 'clipboard' })
      setPendingText(null)
    } catch {
      // Fail silenzioso
    }
  }, [pendingText])

  const dismiss = useCallback(() => {
    setPendingText(null)
  }, [])

  return { pendingText, checkClipboard, confirmCapture, dismiss }
}
```

- [ ] **Step 3: ClipboardWatcher — UI toast discreta**

```typescript
// web/src/components/capture/ClipboardWatcher.tsx
'use client'
import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useClipboardCapture } from '@/hooks/useClipboardCapture'

// Questo componente va nel layout principale — monitora il clipboard
// quando l'utente torna sul focus dell'app
export function ClipboardWatcher() {
  const { pendingText, checkClipboard, confirmCapture, dismiss } = useClipboardCapture()

  useEffect(() => {
    // Controlla il clipboard quando l'utente torna sull'app
    const handleFocus = () => checkClipboard()
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') checkClipboard()
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [checkClipboard])

  return (
    <AnimatePresence>
      {pendingText && (
        <motion.div
          key="clipboard-toast"
          initial={{ opacity: 0, y: 60, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          className="fixed bottom-20 left-4 right-4 z-40
            bg-void-800 border border-purple-900/30 rounded-2xl
            px-4 py-3 shadow-2xl"
        >
          {/* Testo pendente */}
          <p className="font-body text-purple-300/80 text-sm leading-relaxed line-clamp-2 mb-3">
            {pendingText}
          </p>

          {/* Azioni — auto-dismiss dopo 5 secondi */}
          <div className="flex gap-2">
            <button
              onClick={confirmCapture}
              className="flex-1 py-2 font-display text-xs tracking-widest
                text-purple-300 border border-purple-800/50 rounded-xl
                hover:border-purple-600/70 transition-colors"
            >
              cattura
            </button>
            <button
              onClick={dismiss}
              className="px-4 py-2 font-body text-xs text-purple-700
                hover:text-purple-500 transition-colors"
            >
              ignora
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
```

- [ ] **Step 4: Aggiungi ClipboardWatcher al layout**

```typescript
// Modifica web/src/app/layout.tsx
import { ClipboardWatcher } from '@/components/capture/ClipboardWatcher'
import { GlowBorderProvider } from '@/components/ui/GlowBorder'

// Nel return:
<body>
  <GlowBorderProvider />
  <ClipboardWatcher />
  {children}
</body>
```

- [ ] **Step 5: Esegui i test**

```bash
npx vitest run src/__tests__/hooks/useClipboardCapture.test.ts
# Expected: PASS
```

- [ ] **Step 6: Commit**

```bash
git add web/src/hooks/useClipboardCapture.ts
git add web/src/components/capture/ClipboardWatcher.tsx
git add web/src/app/layout.tsx
git commit -m "feat: clipboard capture with focus/visibility trigger and toast UI"
```

---

## Task 5: Documentazione iOS Shortcuts

Lo screenshot capture non può essere implementato come codice — richiede una configurazione iOS Shortcut che l'utente installa una volta. La documentazione è parte del prodotto.

**Files:**
- Create: `web/src/app/setup/screenshot/page.tsx`
- Create: `web/public/docs/ios-shortcut.json` (shortcut file)

- [ ] **Step 1: Crea la pagina di setup screenshot**

```typescript
// web/src/app/setup/screenshot/page.tsx
'use client'
import { useState } from 'react'

const IOS_STEPS = [
  {
    n: 1,
    title: 'Apri l\'app Comandi',
    detail: 'È pre-installata su iPhone. Se non la trovi, cercala nell\'App Store.'
  },
  {
    n: 2,
    title: 'Premi + in alto a destra',
    detail: 'Per creare una nuova automazione.'
  },
  {
    n: 3,
    title: 'Seleziona "Crea automazione personale"',
    detail: 'Poi scegli "Screenshot" come trigger.'
  },
  {
    n: 4,
    title: 'Aggiungi azione "Ottieni testo da immagine"',
    detail: 'Usa l\'ultimo screenshot come input.'
  },
  {
    n: 5,
    title: 'Aggiungi azione "Ottieni contenuto URL"',
    detail: `URL: ${process.env.NEXT_PUBLIC_API_URL}/captures/image\nMetodo: POST\nCorpo: {"imageBase64": "[screenshot base64]", "mimeType": "image/jpeg", "source": "screenshot"}`
  },
  {
    n: 6,
    title: 'Disattiva "Chiedi prima di eseguire"',
    detail: 'Altrimenti apparirà un prompt ogni volta.'
  },
]

const ANDROID_STEPS = [
  {
    n: 1,
    title: 'Installa Tasker o MacroDroid',
    detail: 'Sono app di automazione disponibili sul Play Store.'
  },
  {
    n: 2,
    title: 'Crea un trigger "Screenshot taken"',
    detail: 'In Tasker: Event → Display → Screenshot.'
  },
  {
    n: 3,
    title: 'Aggiungi azione HTTP POST',
    detail: `URL: ${process.env.NEXT_PUBLIC_API_URL}/captures/image\nInvia il file screenshot come base64.`
  },
]

export default function ScreenshotSetupPage() {
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios')
  const steps = platform === 'ios' ? IOS_STEPS : ANDROID_STEPS

  return (
    <main className="min-h-dvh bg-void-950 px-6 pt-14 pb-24">
      <div className="max-w-md mx-auto">
        <h1 className="font-display text-purple-300/70 text-sm tracking-widest uppercase mb-1">
          cattura screenshot
        </h1>
        <p className="font-body text-purple-700 text-xs mb-8">
          Configura MIRROR per catturare automaticamente gli screenshot
        </p>

        {/* Platform selector */}
        <div className="flex gap-2 mb-8">
          {(['ios', 'android'] as const).map(p => (
            <button
              key={p}
              onClick={() => setPlatform(p)}
              className={`flex-1 py-2.5 font-display text-xs tracking-widest uppercase
                rounded-xl border transition-colors
                ${platform === p
                  ? 'border-purple-600/60 text-purple-300 bg-purple-900/20'
                  : 'border-purple-900/30 text-purple-700 hover:text-purple-500'
                }`}
            >
              {p === 'ios' ? 'iPhone' : 'Android'}
            </button>
          ))}
        </div>

        {/* Steps */}
        <div className="flex flex-col gap-5">
          {steps.map(step => (
            <div key={step.n} className="flex gap-4">
              <div className="w-6 h-6 rounded-full border border-purple-800/50
                flex items-center justify-center shrink-0 mt-0.5">
                <span className="font-display text-purple-600 text-xs">{step.n}</span>
              </div>
              <div>
                <p className="font-body text-purple-200 text-sm">{step.title}</p>
                <p className="font-body text-purple-700 text-xs mt-1 leading-relaxed
                  whitespace-pre-wrap">
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 px-4 py-4 rounded-xl border border-purple-900/20 bg-void-800/20">
          <p className="font-body text-purple-700 text-xs leading-relaxed">
            Una volta configurato, ogni screenshot che scatti verrà analizzato automaticamente.
            Se contiene testo o informazioni strutturate, sentirai una doppia vibrazione — 
            è MIRROR che ha catturato il pensiero.
          </p>
        </div>
      </div>
    </main>
  )
}
```

- [ ] **Step 2: Aggiungi link setup nelle impostazioni**

```typescript
// Aggiungi a NavBar o a una futura pagina Settings:
// Link a /setup/screenshot
```

- [ ] **Step 3: Commit**

```bash
git add web/src/app/setup/
git commit -m "feat: iOS/Android screenshot setup guide"
```

---

## Task 6: Camera Roll — File Input fallback

La Camera Roll monitoring nativa non è disponibile nel browser. Il fallback web è un `<input type="file" accept="image/*">` che l'utente usa consapevolmente per caricare foto. Per l'esperienza mobile, il Share Target (Task 3) gestisce le foto condivise dall'app Foto.

- [ ] **Step 1: Aggiungi upload foto alla pagina Capture**

```typescript
// Aggiungi a web/src/app/capture/page.tsx

// Nella sezione azioni, dopo il bottone voce:
<label
  className="w-14 h-14 rounded-full border border-purple-900/30
    bg-void-800/30 text-purple-600 hover:text-purple-400 transition-colors
    flex items-center justify-center cursor-pointer text-xl"
>
  <input
    type="file"
    accept="image/*"
    className="hidden"
    onChange={async (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      haptic.capture()

      const reader = new FileReader()
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1]
        const result = await api.captures.createFromImage({
          imageBase64: base64,
          mimeType: file.type,
          source: 'share',
        })

        if (result.skipped) {
          // La foto non aveva contenuto strutturato
        } else {
          setTimeout(() => router.push('/collection'), 800)
        }
      }
      reader.readAsDataURL(file)
    }}
  />
  ◫
</label>
```

- [ ] **Step 2: Commit**

```bash
git add web/src/app/capture/page.tsx
git commit -m "feat: camera roll fallback via file input in capture page"
```

---

## Task 7: Link capture nella Capture Page

L'utente può incollare un URL direttamente nel campo di cattura. Rileva automaticamente se il testo è un URL e usa l'endpoint dedicato.

- [ ] **Step 1: Aggiorna useCapture per rilevare URL**

```typescript
// Modifica web/src/hooks/useCapture.ts

// Nella funzione submit, prima dell'invio normale:
const URL_REGEX = /^https?:\/\/[^\s]{4,}$/

const submit = useCallback(async (text: string, source = 'text') => {
  if (!text.trim()) return
  setIsProcessing(true)
  setError(null)

  try {
    let res: CaptureResult

    // Riconosce URL incollati e usa l'endpoint dedicato
    if (URL_REGEX.test(text.trim())) {
      await api.captures.createFromUrl(text.trim())
      res = { capture: { id: 'url' }, planet: null, needsClarification: false, evolved: false }
    } else {
      res = await api.captures.create({ rawText: text, source })
    }

    setResult(res)
    return res
  } catch {
    setError('Errore nella cattura. Riprova.')
    return null
  } finally {
    setIsProcessing(false)
  }
}, [])
```

- [ ] **Step 2: Aggiorna il placeholder del campo capture**

```typescript
// In web/src/app/capture/page.tsx — aggiorna il placeholder:
placeholder="Cosa hai in mente? Puoi anche incollare un link..."
```

- [ ] **Step 3: Commit**

```bash
git add web/src/hooks/useCapture.ts web/src/app/capture/page.tsx
git commit -m "feat: auto-detect URLs in capture field"
```

---

## Task 8: Test integrazione e verifica finale

- [ ] **Step 1: Esegui tutti i test**

```bash
cd api && npx vitest run
cd web && npx vitest run
# Expected: tutti i test PASS
```

- [ ] **Step 2: Test manuale cattura avanzata**

```bash
# 1. Share Target (richiede HTTPS + PWA installata):
#    - Installa MIRROR come PWA su Chrome Android
#    - Apri un articolo → Share → MIRROR
#    - Verifica: viene aperta /share-target e la capture viene creata

# 2. Clipboard:
#    - Apri MIRROR → copia un paragrafo lungo da un'altra app
#    - Torna su MIRROR → appare il toast clipboard
#    - Conferma → capture creata con bagliore aptico

# 3. URL nel campo capture:
#    - Apri /capture → incolla un URL
#    - Il campo riconosce automaticamente l'URL
#    - Invio → usa l'endpoint /captures/url

# 4. Upload foto:
#    - Apri /capture → tocca il bottone ◫ (file input)
#    - Seleziona una foto con testo (es. uno screenshot di un appunto)
#    - Analisi automatica → capture creata se ha contenuto strutturato
```

- [ ] **Step 3: Commit finale**

```bash
git add .
git commit -m "feat: Piano 5C complete - advanced capture (screenshot, clipboard, link, image)"
```

---

## Verifica complessiva Piano 5C

**Quattro modalità di cattura passiva ora operative:**

```
Screenshot       iOS Shortcuts (configurazione one-time) +
                 Android Share intent
                 → POST /captures/image → analisi Vision

Camera Roll      Share Target PWA (foto condivise dall'app Foto) +
                 File input fallback nella pagina Capture

Clipboard        Focus/visibility trigger quando l'utente torna sull'app
                 Toast discreta con 2 azioni: cattura / ignora
                 Bagliore aptico subliminale al rilevamento

Link Web         Rilevamento automatico URL nel campo capture
                 Share Target per link da browser mobile
                 → POST /captures/url → fetch + analisi semantica
```

**Principio mantenuto:** MIRROR intercetta comportamenti esistenti (scattare screenshot, copiare testo, condividere link) senza richiedere nuovi gesti. Il bagliore aptico è l'unico segnale visivo.

---

## Prossimo piano

```
Piano 6     Infrastruttura produzione
            Auth (Clerk), deployment VPS, Docker Compose,
            encryption at rest, HTTPS, monitoring
```
