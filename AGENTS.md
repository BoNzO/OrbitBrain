# AGENTS.md — OrbitBrain

## 1. Direttive prime

- **Semplicità radicale (KISS)**: la soluzione più semplice che funziona è quella giusta. Niente over-engineering, niente pattern superflui.
- **Alta manutenibilità**: il codice si legge più spesso di quanto si scriva. Chiunque (me incluso tra 6 mesi) deve capire tutto in pochi secondi.
- **Niente furbizie**: zero reflection a runtime, zero metaprogrammazione, zero generici inutili, zero trick di performance prematuri.
- **Separazione delle responsabilità**: logica e UI sono sempre separabili (preparazione al passaggio mobile con Expo/React Native).

## 2. Project mode: no-mistakes

Ogni modifica al codice passa dal gate `no-mistakes`. Mai push diretti su `main`.

Flusso:

```
branch → git push no-mistakes → pipeline AI (review → test → docs → lint) → push su origin → PR pulita
```

Configurazione: `.no-mistakes.yaml` (generato da `no-mistakes init`).
Pipeline agents: opencode (fallback claude/codex).

## 3. Styleguide TypeScript / React

### 3.1 TypeScript

- **strict mode sempre attivo**. `noAny` a livello di linter. Nessuna eccezione.
- Tipi espliciti ai confini: funzioni esportate, props dei componenti, risposte API, parametri di funzione che attraversano moduli.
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
src/
├── core/           # Logica pura platform-agnostic (zero import React/DOM)
│   ├── lib/        # Utility generiche, helper, funzioni pure
│   ├── types/      # Tipi condivisi, interfacce core
│   └── hooks/      # Hooks React che usano solo core logic
├── ui/             # Componenti React (solo JSX + stili + eventi)
│   ├── components/ # Componenti riutilizzabili
│   ├── pages/      # Pagine / route
│   └── styles/     # Stili globali, temi
├── app/            # Entry point, setup app
└── test/           # Test setup, mocks, fixtures
```

- **File ≤ 250 righe**. Oltre: fattorizzare o spostare in un nuovo file.
- **Funzioni ≤ 30 righe**. Una funzione fa **una cosa**.
- **Early return**. Niente `if/else` annidati oltre 2 livelli.

### 3.4 Core/UI separation

Tutta la logica che **non richiede il DOM** vive in `src/core/`:

- Validazione, parsing, calcoli
- State machine, store logic (se usiamo Zustand/Jotai, la definizione dello store va in core)
- Tipi e interfacce condivisi
- Chiamate API (fetch/axios wrapper)

I componenti in `src/ui/` importano da core, mai il contrario.

### 3.5 Error handling

- Ogni funzione che può fallire **restituisce un Result o lancia un errore tipizzato**.
- Niente `catch (e)` generico. Tipizzare l'errore o controllare il tipo.
- A livello UI: error boundary per componente, stato `error` nei componenti.

### 3.6 Test

- **Unit test per `core/`** con Vitest. Ogni funzione pura ha test.
- **Component test per `ui/`** (con React Testing Library).
- **E2E con chrome-devtools-axi** per flussi critici (login, checkout, navigation core).
- Test non obbligatori su UI puramente presentazionale (ma meglio averli).

## 4. Git workflow

### Branch

- `main` — protetto, si scrive solo via PR da gate no-mistakes
- `feat/<nome>` — nuove feature
- `fix/<nome>` — bug fix
- `chore/<nome>` — refactoring, tooling, docs

### Commit

Conventional Commits:

```
feat: add user authentication
fix: handle empty state in search results
chore: update eslint config
docs: add API documentation
```

### PR

- Ogni PR è creata automaticamente da `git push no-mistakes`
- Il body della PR è generato dalla pipeline AI
- La PR non viene mergiata senza approvazione del gate (CI + AI review)

## 5. Workflow operativo con i tool AXI

| Azione                  | Comando/tool                                          |
| ----------------------- | ----------------------------------------------------- |
| Iniziare un task        | Creare branch → `feat/nome`                           |
| Push con gate           | `git push no-mistakes`                                |
| Gestire issue / PR / CI | `gh-axi` (mai `gh` raw)                               |
| Verifica browser        | `chrome-devtools-axi` (snapshot, console, lighthouse) |
| Review piani/design     | `lavish-axi` (apre HTML nel browser per annotazioni)  |
| Aggiornare tool         | `no-mistakes update`, `gh-axi update`, ecc.           |

Regola: ogni nuova funzionalità UI deve essere verificata con `chrome-devtools-axi` (snapshot + console check) prima di dichiararla completa.

## 6. Regole hard (update obbligatorio dopo ogni task)

### 6.1 Regola PROGRESS

Dopo ogni task completato e prima di passare dal gate no-mistakes, l'agente **DEVE** aggiornare `PROGRESS.md`:

- Aggiungere una riga al log con data, descrizione del task, esito e link PR
- Aggiornare la sezione `Current status` (stato fase, next up)

### 6.2 Regola piani

Nessuna fase inizia senza un `docs/phases/phase-XX-nome.md` approvato.
I task della fase si spuntano nel file del piano durante l'esecuzione.
`PROGRESS.md` punta sempre alla fase attiva.

## 7. Definition of Done

Un task è **fatto** quando:

- `pnpm check` (lint + typecheck + format) passa
- Il gate no-mistakes ha superato tutte le fasi (review, test, docs, lint)
- La PR è aperta con corpo generato
- `PROGRESS.md` e `docs/phases/` sono aggiornati
- (per task UI) chrome-devtools-axi ha verificato la modifica nel browser

## 8. Comandi

```bash
pnpm dev          # Avvia dev server (dalla fase 2)
pnpm build        # Build di produzione
pnpm lint         # ESLint
pnpm format       # Prettier write
pnpm format:check # Prettier check
pnpm typecheck    # tsc --noEmit
pnpm test         # Vitest
pnpm check        # eslint + format:check + typecheck (CI)
```
