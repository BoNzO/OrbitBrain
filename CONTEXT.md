# MIRROR v3 — Guida per Agent Autonomo

## Cos'è questo progetto

MIRROR è un sistema di esternalizzazione cognitiva per persone con ADHD.
Ogni Mondo cognitivo dell'utente è un **Pianeta** che orbita nel suo sistema solare personale.
Il cuore del sistema è un **Motore Semantico** che legge l'intero corpus di note,
trova connessioni, aggrega temi, e genera insight che l'utente non vede da solo.

Leggi `docs/mirror-design-v3.md` prima di iniziare qualsiasi piano.

---

## Regole operative

1. **Leggi il piano prima di scrivere codice** — ogni piano è autonomo e completo.
1. **Segui le regole di sviluppo del file AGENTS.md** — sono direttive insindacabili e obbligatorie non aggirarle in nessun modo.
2. **Esegui i test dopo ogni task** — se un test fallisce, correggi prima di proseguire.
3. **Fai il commit dopo ogni task** — messaggio esatto indicato nel piano.
4. **Aggiorna PROGRESS.md** dopo ogni commit — marca `[x]` il task completato.
5. **In caso di errore bloccante** — documenta in `PROGRESS.md → blockers` e fermati.
6. **Non modificare i piani** — se trovi un'inconsistenza, documentala ma esegui come scritto.

---

## Struttura repository

```
OrbitBrain/
├── AGENTS.md                        ← Direttive relative alla modalità di sviluppo
├── CONTEXT.md                       ← Sei qui
├── PROGRESS.md                      ← Aggiorna dopo ogni task
├── docs/
│   ├── mirror-design-v3.md          ← Specifica prodotto completa
│   ├── FILE-RECAP.md                ← Mappa di tutti i file del progetto
│   ├── plan-1-backend-v3.md         ← Piano 1 (inizia qui)
│   ├── plan-2-planets-v3.md         ← Piano 2
│   ├── plan-3-frontend-v3.md        ← Piano 3
│   ├── plan-4-semantic-engine-v3.md ← Piano 4
│   ├── plan-5a-screens-v3.md        ← Piano 5A
│   ├── plan-5b-gestures.md          ← Piano 5B (invariato da v2)
│   ├── plan-5c-capture.md           ← Piano 5C (invariato da v2)
│   └── plan-6-infra.md              ← Piano 6 (invariato da v2)
├── api/                             ← Creato dal Piano 1
├── web/                             ← Creato dal Piano 3
└── infra/                           ← Creato dal Piano 6
```

---

## Ordine esecuzione

```
Piano 1 v3  →  Piano 2 v3  →  Piano 3 v3  →  Piano 4 v3
                                    ↓
                    Piano 5A v3 → Piano 5B → Piano 5C
                                    ↓
                               Piano 6
```

### Piano 1 — Core Backend
**File:** `docs/plan-1-backend-v3.md`
**Dipendenze:** nessuna
**Prerequisiti:** Node.js 20+, Git
**Output:** API Fastify, SQLite, pianeti, note, import, daily surface
**Test:** `cd api && npx vitest run` → tutti verdi

### Piano 2 — Planet Generator
**File:** `docs/plan-2-planets-v3.md`
**Dipendenze:** Piano 1
**Prerequisiti aggiuntivi:** Redis, API key Replicate, API key Cloudflare R2
**Output:** Genome cosmologico, Replicate isometrico, sprite sheet pianeti, libreria pre-generata
**Test:** `cd api && npx vitest run` → tutti verdi
**Nota:** `npm run generate-library` va eseguito una sola volta con API keys reali

### Piano 3 — Frontend PWA
**File:** `docs/plan-3-frontend-v3.md`
**Dipendenze:** Piano 1
**Output:** Sistema Solare (home orbitale), Import Apple Notes, Capture, Daily Surface
**Test:** `cd web && npx vitest run` → tutti verdi

### Piano 4 — Motore Semantico
**File:** `docs/plan-4-semantic-engine-v3.md`
**Dipendenze:** Piano 1
**Output:** Aggregatore Continuo, Gestore Pianeti, Ragionatore Contestuale, Etere, Energy, Saturazione
**Test:** `cd api && npx vitest run` → tutti verdi

### Piano 5A — Schermate Mancanti (v3)
**File:** Piano 5A v2 con rinomina creature→planet + nuova PlanetNotesList
**Dipendenze:** Piano 3 + Piano 4
**Output:** Planet detail, Essenza, La Memoria
**Test:** `cd web && npx vitest run` → tutti verdi

### Piano 5B — Gesture Avanzate
**File:** `docs/plan-5b-gestures.md` (invariato)
**Dipendenze:** Piano 3
**Output:** Periscopio, Eclipse Mode
**Nota:** Sostituisci `creature` → `planet` in tutti i riferimenti

### Piano 5C — Cattura Avanzata
**File:** `docs/plan-5c-capture.md` (invariato)
**Dipendenze:** Piano 1 + Piano 3
**Output:** Screenshot, Clipboard, Share Target, Link web

### Piano 6 — Infrastruttura
**File:** `docs/plan-6-infra.md` (invariato)
**Dipendenze:** tutti i piani precedenti
**Prerequisiti:** VPS Hetzner, dominio, Clerk secret key
**Output:** Docker, HTTPS, Auth, Backup, Deploy

---

## Prerequisiti globali

```bash
node --version    # >= 20.0.0
npm --version     # >= 10.0.0
docker --version  # >= 24.0.0 (necessario dal Piano 2)
git --version     # qualsiasi
```

### Variabili Piano 1 (api/.env)
```
OPENCODE_API_KEY=
OPENCODE_BASE_URL=https://api.opencode.ai/v1
OPENCODE_MODEL=deepseek-v4-pro
DATABASE_PATH=./mirror.db
PORT=3001
NODE_ENV=development
```

### Variabili aggiuntive Piano 2 (api/.env)
```
REPLICATE_API_KEY=
REPLICATE_MODEL_VERSION=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=mirror-planets
R2_PUBLIC_URL=https://pub-xxx.r2.dev
REDIS_URL=redis://localhost:6379
```

### Variabili Piano 3 (web/.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
```

---

## Come riprendere da un punto intermedio

```bash
# Leggi PROGRESS.md per trovare l'ultimo task completato
cat PROGRESS.md

# Verifica lo stato Git
git log --oneline -20

# Verifica i test
cd api && npx vitest run
cd ../web && npx vitest run

# Riprendi dall'ultimo task NON completato nel piano corrente
```

---

## Glossario v3

| Termine | Significato |
|---|---|
| Pianeta | Mondo cognitivo dell'utente — sfera di interesse visualizzata come pianeta |
| Sistema Solare | La home — pianeti in orbita attorno all'utente/stella |
| Orbita | Distanza dal centro = attività recente (vicino=attivo, lontano=dormiente) |
| Massa | Peso cognitivo del pianeta = note × varietà semantica |
| Nota | Testo nel corpus di un pianeta (da capture o import) |
| Capture | Evento di input utente (testo, voce, screenshot...) |
| Nebulosa | Stadio iniziale pianeta (0-2 note) |
| Galassia | Stadio finale pianeta (80+ note) |
| Import | Caricamento massivo note da Apple Notes (.enex/.html/.txt) |
| Motore Semantico | Aggregatore + Gestore Pianeti + Ragionatore Contestuale |
| Aggregatore | Rielabora il corpus periodicamente, trova cluster, propone merge/split |
| Insight | Connessione sorprendente generata dal Ragionatore Contestuale |
| Etere | Archivio profondo — ricerca semantica su tutte le note |
| Daily Surface | I 9 elementi più rilevanti mostrati ogni mattina |
| Periscopio | Gesto a due dita che ruota la Daily Surface come cilindro 3D |
| Eclipse Mode | Long press → un pianeta monopolizza la Daily Surface |
