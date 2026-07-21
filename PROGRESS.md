# MIRROR v3 — Progress Tracking

> Aggiorna dopo ogni task. `[x]` = completato, `[ ]` = da fare, `[~]` = in corso.

---

## Stato generale

```
Fase 0      [x] Governance alignment (pnpm workspaces, docs committed, AGENTS.md)
Piano 1 v3  [x] Core Backend
Piano 2 v3  [x] Planet Generator
Piano 3 v3  [x] Frontend PWA
Piano 4 v3  [x] Motore Semantico
Piano 5A v3 [x] Schermate Mancanti
Piano 5B    [x] Gesture Avanzate
Piano 5C    [x] Cattura Avanzata
Piano 6     [x] Infrastruttura Produzione
```

---

## Piano 1 v3 — Core Backend

- [ ] Task 1: Setup progetto
- [ ] Task 2: Database schema (planets, notes, captures, intents, import_sessions)
- [ ] Task 3: Config e tipi condivisi
- [ ] Task 4: Interpretation Agent
- [ ] Task 5: Planet Service (orbital mechanics, evolution)
- [ ] Task 6: Import Service (enex/html/txt parser)
- [ ] Task 7: Capture Service (crea note + intents su pianeti)
- [ ] Task 8: Surface Service (Daily Surface + portaOggi)
- [ ] Task 9: Routes e Server (planets, captures, surface, import)
- [ ] Task 10: Test integrazione E2E

**Note:**

---

## Piano 2 v3 — Planet Generator

- [ ] Task 1: Dipendenze e migrazione DB (planet_library)
- [ ] Task 2: Tipi aggiuntivi (PlanetType, PlanetEvolutionJob)
- [ ] Task 3: Genome Agent (DNA cosmologico)
- [ ] Task 4: Image Agent (Replicate isometrico)
- [ ] Task 5: Sprite Service (Sharp assembler isometrico)
- [ ] Task 6: Storage Service (Cloudflare R2)
- [ ] Task 7: Image Service (orchestratore pipeline)
- [ ] Task 8: BullMQ Evolution Queue
- [ ] Task 9: Script Planet Library (one-shot, 30 pianeti)

**Note:**

---

## Piano 3 v3 — Frontend PWA

- [ ] Task 1: Setup Next.js + Tailwind tema cosmico
- [ ] Task 2: Tipi e API client v3
- [ ] Task 3: PlanetCanvas (animator isometrico)
- [ ] Task 4: Cold Start — NebulaWaiting
- [ ] Task 5: Sistema Solare (layout orbitale)
- [ ] Task 6: Import Page (uploader + review pianeti)
- [ ] Task 7: Capture, Surface, Daily Surface
- [ ] Task 8: PWA manifest e build finale

**Note:**

---

## Piano 4 v3 — Motore Semantico

- [ ] Task 1: Migrazione DB (embeddings, insights, proposals, energy_events)
- [ ] Task 2: Embedding Agent
- [ ] Task 3: Clustering Agent
- [ ] Task 4: Reasoning Agent
- [ ] Task 5: Etere Service (notes + captures)
- [ ] Task 6: Aggregator Service (Aggregatore Continuo)
- [ ] Task 7: Planet Manager Service (merge, split lifecycle)
- [ ] Task 8: Reasoning Service + Semantic Engine Orchestrator
- [ ] Task 9: Routes Motore Semantico
- [ ] Task 10: Test integrazione Piano 4

**Note:**

---

## Piano 5A v3 — Schermate Mancanti

- [ ] Task 1: Tipi aggiuntivi + API client (notes endpoint)
- [ ] Task 2: Hook usePlanetDetail
- [ ] Task 3: PlanetPinchSplit (drag-to-split con grace period)
- [ ] Task 4: PlanetIntentsList + PlanetNotesList
- [ ] Task 5: Planet Detail Page (tab intents/note/separa)
- [ ] Task 6: Hook useEtereSearch
- [ ] Task 7: Essenza Page
- [ ] Task 8: La Memoria Page (sistema solare storico)
- [ ] Task 9: Verifica finale

**Note:**

---

## Piano 5B — Gesture Avanzate

- [ ] Task 1: Backend Porta Oggi
- [ ] Task 2: useTwoFingerRotation Hook
- [ ] Task 3: PeriscopeBack Component
- [ ] Task 4: PeriscopeView Component
- [ ] Task 5: useEclipseMode Hook
- [ ] Task 6: EclipseOverlay Component (creature→planet refs)
- [ ] Task 7: Integrazione Daily Surface
- [ ] Task 8: Verifica finale

**Note:** Sostituire creature→planet in tutti i riferimenti

---

## Piano 5C — Cattura Avanzata

- [ ] Task 1: Multimodal Agent (Vision + URL)
- [ ] Task 2: Endpoint /captures/image e /captures/url
- [ ] Task 3: PWA Share Target
- [ ] Task 4: Clipboard Capture
- [ ] Task 5: Guida iOS/Android screenshot
- [ ] Task 6: Camera Roll fallback (file input)
- [ ] Task 7: Auto-detect URL in capture field
- [ ] Task 8: Test integrazione

**Note:**

---

## Piano 6 — Infrastruttura Produzione

- [ ] Task 1: Clerk Auth (API + frontend middleware)
- [ ] Task 2: Dockerfile API
- [ ] Task 3: Dockerfile Web
- [ ] Task 4: Docker Compose (4 servizi)
- [ ] Task 5: Nginx + HTTPS
- [ ] Task 6: Environment e secrets
- [ ] Task 7: Script backup SQLite → R2
- [ ] Task 8: Script deploy zero-downtime
- [ ] Task 9: Primo deploy VPS
- [ ] Task 10: DEPLOY.md

**Note:**

---

## Blockers attivi

_Nessun blocker._

---

## Deviazioni e incongruenze documentate

Queste deviazioni sono state applicate rispetto a quanto scritto nei piani. Non modificano la logica dei piani (regola 6 CONTEXT.md), solo l'infrastruttura di esecuzione.

| #   | Piano          | Scritto                          | Realtà                                               | Impatto                                                                                      |
| --- | -------------- | -------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1   | Tutti          | Root directory `mirror/`         | `OrbitBrain/`                                        | Nessuno — i comandi si eseguono dalla root actuale                                           |
| 2   | Piano 1 Task 1 | `git init`                       | Già fatto (repo init)                                | Saltato                                                                                      |
| 3   | Tutti          | npm workspaces                   | **pnpm workspaces**                                  | `npm install` → `pnpm add --filter <pkg>`; `npm run` → `pnpm`; stessi test (vitest via pnpm) |
| 4   | Design doc     | PostgreSQL + pgvector            | **SQLite** (better-sqlite3, embedding JSON)          | I piani sono autorevoli — design doc da correggere                                           |
| 5   | Design doc     | Claude API (batch mode)          | **OpenCode Go API** (deepseek-v4-pro via OpenAI SDK) | I piani sono autorevoli — design doc da correggere                                           |
| 6   | FILE-RECAP     | File root `AGENT.md`             | `AGENTS.md` (standard opencode)                      | Nessuno                                                                                      |
| 7   | Piano 1 env    | `OPENCODE_MODEL=deepseek-v4-pro` | **Da verificare** quando si avrà la chiave API       | Nome modello non verificabile senza chiave; test mockati non la richiedono                   |
| 8   | AGENTS.md §2   | gate no-mistakes                 | **Sospeso** (no repo remoto)                         | Workflow: branch → commit → merge locale. Il gate si riattiva alla creazione del repo        |

## Log sessioni

| Data       | Piano    | Task                                                                                                       | Commit hash |
| ---------- | -------- | ---------------------------------------------------------------------------------------------------------- | ----------- |
| 2026-07-20 | Piano 1  | Task 1 — Setup progetto                                                                                    | 89fdca8     |
| 2026-07-20 | Piano 1  | Task 2 — Database schema                                                                                   | 04e91b5     |
| 2026-07-20 | Piano 1  | Task 3 — Config e tipi                                                                                     | 86859d0     |
| 2026-07-20 | Piano 1  | Task 4 — Interpretation Agent                                                                              | 8748185     |
| 2026-07-20 | Piano 1  | Task 5 — Planet Service                                                                                    | 3a06080     |
| 2026-07-20 | Piano 1  | Task 6 — Import Service                                                                                    | 1ccb016     |
| 2026-07-20 | Piano 1  | Task 7 — Capture Service                                                                                   | 027f500     |
| 2026-07-20 | Piano 1  | Task 8 — Surface Service                                                                                   | 39e2f32     |
| 2026-07-20 | Piano 1  | Task 9 — Routes e Server                                                                                   | 8ac3b7b     |
| 2026-07-20 | Piano 1  | Task 10 — Test integrazione E2E                                                                            | 517b7fe     |
| 2026-07-20 | Piano 2  | Task 1 — Dipendenze e migrazione                                                                           | 821d54f     |
| 2026-07-20 | Piano 2  | Task 2 — Tipi aggiuntivi                                                                                   | fed0395     |
| 2026-07-20 | Piano 2  | Task 3 — Genome Agent                                                                                      | 2dc85a8     |
| 2026-07-20 | Piano 2  | Task 4 — Image Agent                                                                                       | 710a543     |
| 2026-07-20 | Piano 2  | Task 5 — Sprite Service                                                                                    | 6080448     |
| 2026-07-20 | Piano 2  | Task 6 — Storage Service                                                                                   | abb27b6     |
| 2026-07-20 | Piano 2  | Task 7 — Image Service orchestrator                                                                        | d31df4a     |
| 2026-07-20 | Piano 2  | Task 8 — BullMQ Evolution Queue                                                                            | e9d2e13     |
| 2026-07-20 | Piano 2  | Task 9 — Script Planet Library                                                                             | 22c270e     |
| 2026-07-20 | Piano 3  | Task 1 — Setup + design system                                                                             | 730d442     |
| 2026-07-20 | Piano 3  | Task 2 — Tipi, API client, NavBar                                                                          | 43d5eef     |
| 2026-07-20 | Piano 3  | Task 3 — PlanetCanvas + animator                                                                           | f0e6cfd     |
| 2026-07-20 | Piano 3  | Task 4 — Cold Start                                                                                        | f702eec     |
| 2026-07-20 | Piano 3  | Task 5 — Sistema Solare                                                                                    | 918dff2     |
| 2026-07-20 | Piano 3  | Task 6 — Import Page                                                                                       | c5e2cb3     |
| 2026-07-20 | Piano 3  | Task 7 — Capture, Surface, Daily Surface                                                                   | 7bb9c73     |
| 2026-07-20 | Piano 3  | Task 8 — Build + PWA                                                                                       | dd97624     |
| 2026-07-20 | Piano 4  | Task 1 — Migrazione DB e tipi                                                                              | 9d523f1     |
| 2026-07-20 | Piano 4  | Task 2+3+4 — Embedding, Clustering, Reasoning agents                                                       | e3855df     |
| 2026-07-20 | Piano 4  | Task 5+6+7 — Etere, Aggregator, Planet Manager services                                                    | 0080884     |
| 2026-07-20 | Piano 4  | Task 8+9 — Reasoning Service, Orchestrator, Routes, Scheduler                                              | b94b0a3     |
| 2026-07-20 | Piano 4  | Task 10 — Test integrazione Piano 4                                                                        | 271c69e     |
| 2026-07-20 | Piano 5A | Task 1 — Tipi e API client                                                                                 | a788a2f     |
| 2026-07-20 | Piano 5A | Task 2-8 — usePlanetDetail, PinchSplit, IntentsList, NotesList, Detail page, EtereSearch, Essenza, Memoria | 615d135     |
| 2026-07-20 | Piano 5B | Task 1-8 — Porta Oggi, Periscopio, Eclipse Mode                                                            | 08b2beb     |
| 2026-07-20 | Piano 5C | Task 1-8 — Multimodal agent, capture endpoints, Share Target, Clipboard, Screenshot docs                   | 0f62b36     |
| 2026-07-20 | Piano 6  | Task 1-10 — Dockerfiles, Compose, Nginx, Scripts, Backup, Deploy, DEPLOY.md                                | 6064db9     |
| 2026-07-20 | Piano 6  | Merge feat/plan-6-infra → main                                                                             | f99f715     |
