# OrbitBrain

> Web app → mobile app (Expo/React Native)

## Prerequisiti

- Node 22 (usa `.nvmrc`)
- pnpm
- Git + GitHub CLI (`gh auth login`)
- no-mistakes (`curl -fsSL https://raw.githubusercontent.com/kunchenguid/no-mistakes/main/docs/install.sh | sh`)

## Setup

```bash
pnpm install
```

## Comandi

```bash
pnpm lint          # ESLint
pnpm format        # Prettier write
pnpm format:check  # Prettier check
pnpm typecheck     # tsc --noEmit
pnpm test          # Vitest (dalla fase 2 in poi)
pnpm check         # lint + format:check + typecheck
```

## Workflow

Vedi [AGENTS.md](AGENTS.md) per il contratto operativo completo.
