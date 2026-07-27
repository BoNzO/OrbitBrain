# MIRROR v3 — Recap Completo File

Ogni file del progetto, organizzato per cartella, con il piano di riferimento e lo stato.

---

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

## Legenda

```
✅ NUOVO v3      — scritto nei piani v3 (piani 1-4 riscritti)
🔄 RINOMINA      — identico a v2 con cream→planet e/o aggiustamenti minori
📋 COPIA v2      — copia identica dal piano v2 corrispondente
⚙️ INFRA         — Piano 6 (invariato)
```

---

## Root

```
mirror/
├── AGENT.md                         ✅ Entry point per agent autonomo
├── PROGRESS.md                      ✅ Tracking avanzamento task
├── .gitignore                       ✅ node_modules, .env, *.db, dist
└── .env.production.example          ⚙️ Piano 6 — template env produzione
```

---

## /docs

```
docs/
├── mirror-design-v3.md              ✅ Specifica prodotto v3 (questo progetto)
├── creature-generator-design.md     — Sostituito da plan-2-planets-v3
├── plan-1-backend-v3.md             ✅ Piano 1 riscritto
├── plan-2-planets-v3.md             ✅ Piano 2 riscritto (Planet Generator)
├── plan-3-frontend-v3.md            ✅ Piano 3 riscritto (Solar System + Import)
├── plan-4-semantic-engine-v3.md     ✅ Piano 4 riscritto (Motore Semantico)
├── plan-5b-gestures.md              📋 Piano 5B invariato (Periscopio, Eclipse)
├── plan-5c-capture.md               📋 Piano 5C invariato (Screenshot, Clipboard)
└── plan-6-infra.md                  📋 Piano 6 invariato (Auth, Deploy)
```

---

## /api — Backend

### /api (root)

```
api/
├── package.json                     ✅ Piano 1 v3 — dipendenze aggiornate
├── tsconfig.json                    ✅ Piano 1 v3
├── .env.example                     ✅ Piano 1 v3 — include variabili v3
├── Dockerfile                       ⚙️ Piano 6 — con sqlite3 CLI installata
└── .dockerignore                    ⚙️ Piano 6
```

### /api/src

```
api/src/
├── server.ts                        ✅ Piano 1 v3 — registra tutte le routes v3
├── config.ts                        ✅ Piano 1 v3 — aggiornato per v3
└── types.ts                         ✅ Piano 1 v3 — Planet, Note, Import + Piano 4 v3 Insight
```

### /api/src/db

```
api/src/db/
├── client.ts                        ✅ Piano 1 v3 — esegue 001, 002, 003
├── schema.ts                        — (non usato, schema in migrations)
└── migrations/
    ├── 001_initial.sql              ✅ Piano 1 v3 — planets, notes, captures, intents, import_sessions, daily_surfaces
    ├── 002_genome.sql               ✅ Piano 2 v3 — planet_library
    └── 003_semantic_engine.sql      ✅ Piano 4 v3 — note embeddings, insights, merge/split proposals, energy_events
```

### /api/src/agents

```
api/src/agents/
├── interpretation.agent.ts          ✅ Piano 1 v3 — classifica capture singole (invariata logica)
├── genome.agent.ts                  ✅ Piano 2 v3 — DNA cosmologico pianeta (prompt cosmologico)
├── image.agent.ts                   ✅ Piano 2 v3 — Replicate isometrico pianeti
├── embedding.agent.ts               🔄 Piano 4 v3 — copia da v2, invariato
├── clustering.agent.ts              ✅ Piano 4 v3 — NUOVO: clustering corpus e merge/split detection
├── reasoning.agent.ts               ✅ Piano 4 v3 — NUOVO: insight cognitivi
└── multimodal.agent.ts              📋 Piano 5C — analisi immagini e URL (invariato)
```

### /api/src/services

```
api/src/services/
├── planet.service.ts                ✅ Piano 1 v3 — orbital mechanics, stage evolution
├── capture.service.ts               ✅ Piano 1 v3 — crea note + intents su pianeti
├── surface.service.ts               ✅ Piano 1 v3 — Daily Surface + portaOggi
├── import.service.ts                ✅ Piano 1 v3 — NUOVO: parser enex/html/txt, ImportSession
├── image.service.ts                 ✅ Piano 2 v3 — orchestratore pipeline sprite pianeti
├── sprite.service.ts                ✅ Piano 2 v3 — Sharp assembler isometrico
├── storage.service.ts               🔄 Piano 2 v3 — copia da v2, bucket rinominato
├── etere.service.ts                 🔄 Piano 4 v3 — copia da v2 + indexNote(), search su notes
├── energy.service.ts                🔄 Piano 4 v3 — copia da v2, creature→planet rinomina
├── saturation.service.ts            🔄 Piano 4 v3 — copia da v2, creature→planet rinomina
├── aggregator.service.ts            ✅ Piano 4 v3 — NUOVO: Aggregatore Continuo
├── planet-manager.service.ts        ✅ Piano 4 v3 — NUOVO: Gestore Pianeti (merge, split)
├── reasoning.service.ts             ✅ Piano 4 v3 — NUOVO: Ragionatore Contestuale
└── semantic-engine.service.ts       ✅ Piano 4 v3 — NUOVO: orchestratore motore semantico
```

### /api/src/routes

```
api/src/routes/
├── planets.ts                       ✅ Piano 1 v3 — CRUD pianeti, notes, intents, porta-oggi
├── captures.ts                      ✅ Piano 1 v3 — text/voice + Piano 5C image/url
├── surface.ts                       ✅ Piano 1 v3 — Daily Surface CRUD
├── import.ts                        ✅ Piano 1 v3 — NUOVO: upload file + confirm pianeti
├── semantic-engine.ts               ✅ Piano 4 v3 — NUOVO: engine status, proposals, insights
├── etere.ts                         🔄 Piano 4 v3 — copia da v2
└── energy.ts                        🔄 Piano 4 v3 — copia da v2
```

### /api/src/queues

```
api/src/queues/
├── queue.client.ts                  ✅ Piano 2 v3 — BullMQ planet-evolution queue
└── evolution.worker.ts              ✅ Piano 2 v3 — worker evoluzione pianeta
```

### /api/scripts

```
api/scripts/
└── generate-planet-library.ts       ✅ Piano 2 v3 — genera 30 pianeti pre-built (one-shot)
```

### /api/tests

```
api/tests/
├── db.test.ts                       ✅ Piano 1 v3
├── interpretation.agent.test.ts     ✅ Piano 1 v3
├── planet.service.test.ts           ✅ Piano 1 v3
├── capture.service.test.ts          ✅ Piano 1 v3
├── surface.service.test.ts          ✅ Piano 1 v3
├── import.service.test.ts           ✅ Piano 1 v3 — NUOVO
├── integration.test.ts              ✅ Piano 1 v3 — E2E capture→planet→surface
├── genome.agent.test.ts             ✅ Piano 2 v3
├── image.agent.test.ts              ✅ Piano 2 v3
├── sprite.service.test.ts           ✅ Piano 2 v3
├── storage.service.test.ts          📋 Piano 2 — copia da v2
├── evolution.worker.test.ts         🔄 Piano 2 v3 — rinomina creature→planet
├── embedding.agent.test.ts          📋 Piano 4 — copia da v2
├── clustering.agent.test.ts         ✅ Piano 4 v3 — NUOVO
├── reasoning.agent.test.ts          ✅ Piano 4 v3 — NUOVO
├── aggregator.service.test.ts       ✅ Piano 4 v3 — NUOVO
├── planet-manager.service.test.ts   ✅ Piano 4 v3 — NUOVO
├── multimodal-capture.test.ts       📋 Piano 5C — copia da v2
└── piano4.integration.test.ts       ✅ Piano 4 v3
```

---

## /web — Frontend

### /web (root)

```
web/
├── package.json                     ✅ Piano 3 v3
├── tsconfig.json                    ✅ Piano 3 v3
├── next.config.ts                   ✅ Piano 3 v3 — standalone output
├── tailwind.config.ts               ✅ Piano 3 v3 — tema cosmico blue/void
├── vitest.config.ts                 📋 Piano 3 v2 — invariato
├── Dockerfile                       ⚙️ Piano 6
└── .dockerignore                    ⚙️ Piano 6
```

### /web/public

```
web/public/
├── manifest.json                    ✅ Piano 3 v3 — share_target, tema cosmico
├── icons/
│   ├── icon-192.png                 ⚙️ Da creare (asset grafico)
│   └── icon-512.png                 ⚙️ Da creare (asset grafico)
└── planet-library/                  ✅ Piano 2 v3 — 30 pianeti pre-generati
    └── [planet_type]_[palette]_sheet.png
```

### /web/src/app

```
web/src/app/
├── layout.tsx                       ✅ Piano 3 v3 — ClerkProvider + GlowBorder + ClipboardWatcher
├── globals.css                      ✅ Piano 3 v3 — tema cosmico + stelle di sfondo
├── page.tsx                         ✅ Piano 3 v3 — redirect a /solar-system
├── middleware.ts                    ⚙️ Piano 6 — Clerk middleware
│
├── coldstart/
│   └── page.tsx                     ✅ Piano 3 v3 — NebulaWaiting + frasi rotanti
│
├── solar-system/                    ✅ Piano 3 v3 — NUOVO (era /collection)
│   └── page.tsx                     — Layout orbitale pianeti
│
├── surface/
│   └── page.tsx                     🔄 Piano 3 v3 — copia da v2, purple→blue + planet refs
│
├── capture/
│   └── page.tsx                     🔄 Piano 3 v3 — copia da v2, purple→blue
│
├── planet/                          🔄 Piano 5A v3 — era /creature
│   └── [id]/
│       └── page.tsx                 — Planet detail con tab intents/note/separa
│
├── essenza/
│   └── page.tsx                     🔄 Piano 5A v3 — copia da v2, purple→blue + planet refs
│
├── memoria/
│   └── page.tsx                     🔄 Piano 5A v3 — copia da v2, sistema solare storico
│
├── import/                          ✅ Piano 3 v3 — NUOVO
│   └── page.tsx                     — Upload file + review pianeti proposti
│
├── sign-in/
│   └── [[...sign-in]]/
│       └── page.tsx                 ⚙️ Piano 6 — Clerk sign-in
│
├── share-target/
│   └── page.tsx                     📋 Piano 5C — invariato
│
└── setup/
    └── screenshot/
        └── page.tsx                 📋 Piano 5C — guida iOS/Android
```

### /web/src/components

```
web/src/components/
│
├── planet/
│   ├── PlanetCanvas.tsx             ✅ Piano 3 v3 — isometrico (era CreatureCanvas)
│   ├── SolarSystem.tsx              ✅ Piano 3 v3 — NUOVO: layout orbitale
│   ├── PlanetDetail.tsx             🔄 Piano 5A v3 — era CreatureDetail
│   ├── PlanetIntentsList.tsx        🔄 Piano 5A v3 — era IntentsList
│   ├── PlanetNotesList.tsx          ✅ Piano 5A v3 — NUOVO: lista note (non solo intents)
│   └── PlanetPinchSplit.tsx         🔄 Piano 5A v3 — era PinchCreature (drag-to-split)
│
├── surface/
│   ├── DailySurface.tsx             🔄 Piano 3 v3 — copia da v2, purple→blue + planet refs
│   ├── SurfaceSlot.tsx              🔄 Piano 3 v3 — copia da v2, purple→blue
│   ├── AnchorRow.tsx                📋 Piano 3 v2 — invariato
│   ├── PeriscopeView.tsx            📋 Piano 5B — invariato
│   ├── PeriscopeBack.tsx            📋 Piano 5B — invariato
│   └── EclipseOverlay.tsx           🔄 Piano 5B v3 — copia da v2, creature→planet refs
│
├── capture/
│   ├── CaptureField.tsx             📋 Piano 3 v2 — invariato
│   ├── VoiceCapture.tsx             📋 Piano 3 v2 — invariato
│   ├── ClarificationModal.tsx       📋 Piano 3 v2 — invariato
│   └── ClipboardWatcher.tsx         📋 Piano 5C — invariato
│
├── import/                          ✅ NUOVO — Piano 3 v3
│   ├── ImportUploader.tsx           — Drag&drop + textarea per incolla
│   ├── ImportProgress.tsx           — Progress bar + status
│   └── ProposedPlanetsReview.tsx    — Conferma/rifiuta pianeti proposti
│
├── essenza/
│   └── EtereResult.tsx              🔄 Piano 5A v3 — copia da v2, planet refs
│
├── memoria/
│   └── MemoriaTimeline.tsx          🔄 Piano 5A v3 — mostra sistema solare storico
│
├── coldstart/
│   ├── NebulaWaiting.tsx            ✅ Piano 3 v3 — NUOVO (era SporaWaiting)
│   └── RotatingPhrase.tsx           📋 Piano 3 v2 — invariato
│
└── ui/
    ├── NavBar.tsx                   ✅ Piano 3 v3 — aggiornata con /solar-system e /import
    ├── GlowBorder.tsx               📋 Piano 3 v2 — invariato
    └── HapticFeedback.ts            📋 Piano 3 v2 — invariato
```

### /web/src/hooks

```
web/src/hooks/
├── usePlanets.ts                    ✅ Piano 3 v3 — era useCreatures
├── useDailySurface.ts               🔄 Piano 3 v3 — creature→planet refs
├── useCapture.ts                    📋 Piano 3 v2 — invariato
├── useVoice.ts                      📋 Piano 3 v2 — invariato
├── useHaptic.ts                     📋 Piano 3 v2 — invariato
├── useImport.ts                     ✅ Piano 3 v3 — NUOVO: polling import session
├── usePlanetDetail.ts               🔄 Piano 5A v3 — era useCreatureDetail
├── useEtereSearch.ts                🔄 Piano 5A v3 — copia da v2, planet refs
├── useMemoria.ts                    🔄 Piano 5A v3 — copia da v2, planet refs
├── useTwoFingerRotation.ts          📋 Piano 5B — invariato
├── useEclipseMode.ts                📋 Piano 5B — invariato
└── useClipboardCapture.ts           📋 Piano 5C — invariato
```

### /web/src/lib

```
web/src/lib/
├── types.ts                         ✅ Piano 3 v3 — Planet, Note, Import, ProposedPlanet
├── api.ts                           ✅ Piano 3 v3 — tutti gli endpoint v3
├── animator.ts                      ✅ Piano 3 v3 — PlanetAnimator (isometrico)
└── passive-capture.ts               📋 Piano 5C — invariato
```

### /web/src/__tests__

```
web/src/__tests__/
├── setup.ts                         📋 Piano 3 v2 — invariato
├── components/
│   ├── PlanetCanvas.test.tsx         ✅ Piano 3 v3 — era CreatureCanvas
│   ├── RotatingPhrase.test.tsx       📋 Piano 3 v2 — invariato
│   ├── PlanetPinchSplit.test.tsx     🔄 Piano 5A v3 — era PinchCreature
│   ├── EtereSearch.test.tsx          🔄 Piano 5A v3 — planet refs
│   ├── PeriscopeView.test.tsx        📋 Piano 5B — invariato
│   └── ProposedPlanetsReview.test.tsx ✅ Piano 3 v3 — NUOVO
└── hooks/
    ├── usePlanets.test.ts            ✅ Piano 3 v3 — era useCreatures
    ├── useCreatureDetail.test.ts     🔄 Piano 5A v3 → usePlanetDetail.test.ts
    ├── useEtereSearch.test.ts        🔄 Piano 5A v3 — planet refs
    ├── useTwoFingerRotation.test.ts  📋 Piano 5B — invariato
    ├── useEclipseMode.test.ts        📋 Piano 5B — invariato
    └── useClipboardCapture.test.ts   📋 Piano 5C — invariato
```

---

## /infra — Infrastruttura

```
infra/
├── docker-compose.yml               ⚙️ Piano 6 — redis, api, web, nginx, certbot
├── docker-compose.prod.yml          ⚙️ Piano 6 — override produzione
├── nginx/
│   └── mirror.conf                  ⚙️ Piano 6 — reverse proxy HTTPS
├── certbot/
│   └── renew.sh                     ⚙️ Piano 6 — rinnovo certificati
└── scripts/
    ├── setup-vps.sh                 ⚙️ Piano 6 — bootstrap VPS (one-shot)
    ├── deploy.sh                    ⚙️ Piano 6 — zero-downtime deploy
    └── backup.sh                    ⚙️ Piano 6 — backup SQLite → R2
```

---

## Conteggio totale file

| Categoria | Conteggio |
|---|---|
| File backend (api/) | 47 |
| File frontend (web/) | 56 |
| File infrastruttura (infra/) | 7 |
| File documentazione (docs/) | 9 |
| File root | 4 |
| **Totale** | **~123 file** |

---

## Ordine di esecuzione piani

```
Piano 1 v3  →  Piano 2 v3  →  Piano 3 v3  →  Piano 4 v3
                                    ↓
                    Piano 5A v3 → Piano 5B → Piano 5C
                                    ↓
                               Piano 6
```

### Dipendenze critiche

| Piano | Dipende da | Blocca |
|---|---|---|
| Piano 1 v3 | nessuno | tutti |
| Piano 2 v3 | Piano 1 v3 | nessuno (visivo) |
| Piano 3 v3 | Piano 1 v3 | Piano 5A, 5B |
| Piano 4 v3 | Piano 1 v3 | nessuno |
| Piano 5A v3 | Piano 3 v3 + Piano 4 v3 | nessuno |
| Piano 5B | Piano 3 v3 | nessuno |
| Piano 5C | Piano 1 v3 + Piano 3 v3 | nessuno |
| Piano 6 | tutti | nessuno |

---

## Prerequisiti globali sistema

```bash
# Versioni minime richieste
node --version    # >= 20.0.0
npm --version     # >= 10.0.0
docker --version  # >= 24.0.0
git --version     # qualsiasi
```

### API Keys necessarie

| Servizio | Quando | Dove configurare |
|---|---|---|
| OpenCode Go | Piano 1 v3 (subito) | api/.env |
| Replicate | Piano 2 v3 | api/.env |
| Cloudflare R2 | Piano 2 v3 | api/.env |
| Redis | Piano 2 v3 | `docker run -d -p 6379:6379 redis:alpine` |
| Clerk | Piano 6 | api/.env + web/.env.local |

### Costi mensili stimati

| Servizio | Costo |
|---|---|
| Hetzner CX22 VPS | €4/mese |
| OpenCode Go | €10/mese |
| Replicate (generazione pianeti) | €5-20/mese |
| Cloudflare R2 | €0 (free tier ≤10GB) |
| Clerk (single user) | €0 (free tier) |
| **Totale** | **~€20-35/mese** |

---

## Checklist finale pre-deploy

```
Backend:
[ ] npx vitest run (api/) → tutti verdi
[ ] curl http://localhost:3001/health → {"status":"ok"}
[ ] Import enex funzionante in locale
[ ] Motore semantico: POST /engine/run → risponde

Frontend:
[ ] npx vitest run (web/) → tutti verdi
[ ] npm run build (web/) → build successful
[ ] /solar-system → pianeti visibili in orbita
[ ] /import → upload file + review funzionante
[ ] PWA installabile su Chrome Android

Infrastruttura:
[ ] Docker compose up → tutti i servizi healthy
[ ] HTTPS funzionante su dominio
[ ] Backup script eseguito con successo
[ ] Clerk sign-in funzionante
```
