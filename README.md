# OrbitBrain / MIRROR v3

> Web app → mobile app (Expo/React Native)

## Prerequisiti

- Node 22 (usa `.nvmrc`)
- pnpm
- Docker (opzionale, per Redis)

## Setup

```bash
pnpm install
cp api/.env.example api/.env        # Inserisci OPENCODE_API_KEY (da opencode.ai)
cp web/.env.local.example web/.env.local  # NEXT_PUBLIC_API_URL già pronto
```

## Avvio sviluppo locale

```bash
pnpm dev          # api :3001 + web :3000 in parallelo
```

### Opzionale: Redis (per evolution queue, BullMQ)

```bash
docker run -d -p 6379:6379 redis:alpine
```

**Nota:** senza `OPENCODE_API_KEY` in `api/.env` l'app si avvia ma le funzionalità LLM (capture, genome, clustering, ragionatore) falliscono. La chiave si ottiene su [opencode.ai](https://opencode.ai).

## Comandi

```bash
pnpm dev          # api :3001 + web :3000 in parallelo
pnpm test         # Test ricorsivi (api + web)
pnpm format       # Prettier write
pnpm format:check # Prettier check
```

## Workflow

Vedi [AGENTS.md](AGENTS.md) per il contratto operativo completo.
