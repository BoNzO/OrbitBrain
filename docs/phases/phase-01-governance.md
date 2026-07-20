# Fase 01 — Governance + tooling

## Obiettivo

Impostare le fondamenta del progetto: styleguide, tooling di qualità, gate pre-push, integrazione tool AXI. Nessun codice applicativo.

## Scope

**Incluso:**

- AGENTS.md (contratto operativo + styleguide)
- PROGRESS.md (log dei task)
- Config tooling (TypeScript strict, ESLint, Prettier, EditorConfig)
- CI workflow (GitHub Actions: lint + typecheck + format)
- Installazione e init no-mistakes (gate pre-push)
- Installazione skill AXI (gh-axi, chrome-devtools-axi, lavish)
- Creazione repo GitHub privato + primo commit
- docs/phases/ (piani di implementazione)

**Escluso:**

- Scaffold Vite/React
- Codice applicativo di qualsiasi tipo
- Test E2E
- Setup mobile

## Task

- [x] Creare struttura directory (docs/phases, .github/workflows, src)
- [x] Scrivere AGENTS.md
- [x] Scrivere PROGRESS.md
- [x] Scrivere README.md
- [x] Scrivere docs/phases/README.md (indice fasi)
- [x] Scrivere docs/phases/phase-01-governance.md (questo piano)
- [x] Scrivere docs/phases/phase-02-web-scaffold.md (bozza fase 2)
- [x] Scrivere .editorconfig, .gitattributes, .gitignore, .nvmrc
- [x] Scrivere package.json con script pnpm
- [x] Scrivere tsconfig.json strict
- [x] Scrivere eslint.config.js (flat config, TS + React)
- [x] Scrivere .prettierrc.json + .prettierignore
- [x] Scrivere .github/workflows/ci.yml
- [ ] pnpm install e verifica tooling
- [ ] git init + primo commit
- [ ] gh repo create + push
- [ ] Installare no-mistakes + init
- [ ] Installare skill AXI (gh-axi, chrome-devtools-axi, lavish)
- [ ] Verifica finale end-to-end

## Criteri di accettazione

- `pnpm check` passa (lint + typecheck + format)
- AGENTS.md letto e compreso (è il contratto operativo per l'agente)
- no-mistakes configurato e funzionante (`git push no-mistakes` accetta connessione)
- Skill AXI installate e rilevabili dall'agente
- PROGRESS.md aggiornato
