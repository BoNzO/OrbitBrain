# AGENTS.md — OrbitBrain / MIRROR v3

## 0. Riferimenti

- **Specifica prodotto**: `docs/mirror-design-v3.md`
- **Contesto operativo**: `CONTEXT.md` (contiene regole di esecuzione, glossario, ordine piani)
- **Piani di implementazione**: `docs/plan-1-backend-v3.md` ... `docs/plan-6-infra.md`
- **Progress**: `PROGRESS.md` (checkbox + log sessioni)
- **Struttura file completa**: `docs/FILE-RECAP.md`

Le regole operative in `CONTEXT.md` sono autorevoli per l'esecuzione dei piani. In caso di conflitto tra `AGENTS.md` e `CONTEXT.md`, prevale `CONTEXT.md`.

## 1. Direttive prime

- **Semplicità radicale (KISS)**: la soluzione più semplice che funziona è quella giusta. Niente over-engineering, niente pattern superflui.
- **Alta manutenibilità**: il codice si legge più spesso di quanto si scriva. Chiunque (me incluso tra 6 mesi) deve capire tutto in pochi secondi.
- **Niente furbizie**: zero reflection a runtime, zero metaprogrammazione, zero generici inutili, zero trick di performance prematuri.
- **Separazione delle responsabilità**: logica (backend) e UI (frontend) sono in pacchetti separati (`api/`, `web/`).
- **Piani non modificabili**: se trovi un'inconsistenza in un piano, documentala ma esegui come scritto (regola 6 CONTEXT.md).

## 2. Project mode: local-only (temporaneo)

Il gate `no-mistakes` è configurato ma **sospeso** perché il repo remoto GitHub non esiste ancora.

Workflow attuale:

- `main` — branch di integrazione locale
- `feat/<nome>` — feature branch (es. `feat/plan-1-backend`)
- `chore/<nome>` — refactoring, tooling, docs
- Ogni task va committato sul feature branch con il messaggio esatto indicato dal piano
- A completamento del piano: merge locale `feat/... → main`

**Quando il repo remoto verrà creato**, il gate si riattiverà:

```
branch → git push no-mistakes → pipeline AI → push su origin → PR pulita
```

Pipeline agents: opencode (fallback claude/codex).

## 3. Styleguide

### 3.1 TypeScript

- **strict mode sempre attivo** in ogni package (`api/`, `web/`). Nessuna eccezione.
- Tipi espliciti ai confini: funzioni esportate, props dei componenti, risposte API.
- `unknown` invece di `any` quando il tipo non è determinabile.
- Unioni discriminate per stati mutualmente esclusivi. Mai booleani per rappresentare stati.

### 3.2 Naming

| Cosa                        | Convenzione        | Esempio                |
| --------------------------- | ------------------ | ---------------------- |
| Variabili / funzioni        | `camelCase`        | `getUser(), isLoading` |
| Componenti React            | `PascalCase`       | `UserProfile`          |
| Tipi / interfacce           | `PascalCase`       | `User, UserProps`      |
| Costanti (export top-level) | `UPPER_SNAKE_CASE` | `MAX_RETRY_COUNT`      |
| File                        | `kebab-case`       | `user-profile.tsx`     |
| Directory                   | `kebab-case`       | `auth-utils/`          |

### 3.3 Struttura file

```
OrbitBrain/
├── AGENTS.md           # ← sei qui
├── CONTEXT.md          # ← contesto operativo
├── PROGRESS.md         # ← progress tracker
├── README.md           # quick start
├── docs/               # specifica + piani + mappa file
├── api/                # Backend Fastify + SQLite
│   ├── src/
│   │   ├── server.ts
│   │   ├── config.ts, types.ts
│   │   ├── db/ (client, migrations)
│   │   ├── routes/
│   │   ├── services/
│   │   ├── agents/
│   │   └── queues/
│   └── tests/
├── web/                # Frontend Next.js PWA
│   ├── src/
│   │   ├── app/ (pagine)
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/
│   └── public/
└── infra/              # Docker, nginx, deploy scripts
```

- **File ≤ 250 righe**. Oltre: fattorizzare o spostare in un nuovo file.
- **Funzioni ≤ 30 righe**. Una funzione fa **una cosa**.
- **Early return**. Niente `if/else` annidati oltre 2 livelli.

### 3.4 Separazione backend / frontend

- **`api/`** — tutta la logica server: routing, database, LLM agents, business logic. Zero dipendenze DOM.
- **`web/`** — solo presentazione: componenti React, pagine, orchestrazione API. Importa tipi condivisi da `api/src/types.ts`? No — ogni package ha i propri tipi; il frontend definisce i suoi in `web/src/lib/types.ts`.

### 3.5 Error handling

- Ogni funzione che può fallire **restituisce un Result o lancia un errore tipizzato**.
- Niente `catch (e)` generico. Tipizzare l'errore o controllare il tipo.
- A livello UI: error boundary per componente, stato `error` nei componenti.

### 3.6 Test

- **Backend (`api/tests/`)**: unit test per ogni service/agent + test integrazione E2E. Vitest.
- **Frontend (`web/src/__tests__/`)**: component test + hook test. Vitest.
- **E2E con chrome-devtools-axi** per flussi critici (da integrare in fase avanzata).
- Esegue `pnpm --filter <package> test` dopo ogni task.

## 4. Git workflow

### Branch

- `main` — integrazione locale (protetto, solo merge da feat/chore)
- `feat/<nome>` — nuove feature (es. `feat/plan-1-backend`)
- `fix/<nome>` — bug fix
- `chore/<nome>` — refactoring, tooling, docs

### Commit

Conventional Commits con i messaggi **esatti indicati in ogni piano**.

```
feat: v3 project setup
feat: v3 database schema - planets, notes, import_sessions
feat: v3 config and types - planets, notes, import
feat: interpretation agent
...
```

### Merge

- Nessun merge su main senza test verdi
- In local-only: merge diretto (squash opzionale) da branch a main
- Quando il repo remoto esisterà: sostituito da PR via gate

## 5. Workflow operativo con i tool AXI

| Azione                        | Comando/tool                                          |
| ----------------------------- | ----------------------------------------------------- |
| Iniziare un task              | Creare branch → `feat/<piano>`                        |
| Push con gate (quando attivo) | `git push no-mistakes`                                |
| Gestire issue / PR / CI       | `gh-axi` (sospeso finché non c'è il repo)             |
| Verifica browser              | `chrome-devtools-axi` (snapshot, console, lighthouse) |
| Review piani/design           | `lavish-axi` (apre HTML nel browser per annotazioni)  |
| Aggiornare tool               | `no-mistakes update`, `gh-axi update`, ecc.           |

Regola: ogni nuova funzionalità UI deve essere verificata con `chrome-devtools-axi` (snapshot + console check) prima di dichiararla completa.

## 6. Regole hard (update obbligatorio dopo ogni task)

### 6.1 Regola PROGRESS

Dopo ogni commit (cioè dopo ogni task completato), l'agente **DEVE** aggiornare `PROGRESS.md`:

- Marcare `[x]` il task completato nella checklist del piano corrente
- Aggiungere una riga nel **Log sessioni** con data, piano, task e commit hash
- Aggiornare la sezione **Stato generale** (completamenti)

### 6.2 Regola piani

I piani ufficiali sono i file `docs/plan-<N>-*.md`. Nessuna fase inizia senza che il suo piano sia stato letto e approvato.
I task del piano si spuntano nel `PROGRESS.md` durante l'esecuzione.
`PROGRESS.md` punta sempre al piano attivo.

## 7. Definition of Done

Un task è **fatto** quando:

- I test del package (`pnpm --filter <package> test`) passano
- `pnpm format:check` passa
- Il commit è stato fatto con il messaggio esatto del piano
- `PROGRESS.md` è aggiornato (checklist + log)
- (per task UI) chrome-devtools-axi ha verificato la modifica nel browser

**In local-only** non c'è gate né PR. Il merge su main chiude la fase.

## 8. Comandi

```bash
pnpm dev                # Avvia api + web in parallelo
pnpm test               # Test ricorsivi (api + web)
pnpm --filter api test  # Solo backend
pnpm --filter web test  # Solo frontend
pnpm format             # Prettier write
pnpm format:check       # Prettier check
```
