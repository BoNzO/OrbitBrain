# Fase 02 — Web app scaffold

> Bozza di piano — da espandere quando la fase 01 è completata.

## Obiettivo

Scaffolding di Vite + React + TypeScript, prima pagina funzionante, verifica verde end-to-end (gate → CI → build → deploy preview).

## Scope sospetto

- `npm create vite@latest` con template React + TypeScript
- Pagina home placeholder con collegamento ai principi AGENTS.md
- Primo test Vitest (anche solo "true === true" per verificare la pipeline)
- Verifica con chrome-devtools-axi (snapshot + console)
- Push via no-mistakes → PR
- Aggiornamento PROGRESS.md

## Criteri

- `pnpm dev` avvia il server
- `pnpm build` produce una build pulita
- `pnpm check` (lint + typecheck + format) passa
- Gate no-mistakes passa
- PR creata e CI verde
