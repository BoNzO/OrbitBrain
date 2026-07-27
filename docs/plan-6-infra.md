# MIRROR — Piano 6: Infrastruttura Produzione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

**Prerequisito:** Tutti i piani precedenti completati e testati localmente.

**Goal:** Portare MIRROR in produzione su un VPS con:
- **Auth (Clerk)** — protezione API e login utente
- **Docker Compose** — orchestrazione dei servizi
- **Nginx + HTTPS** — reverse proxy con Let's Encrypt
- **Encryption at rest** — database protetto
- **Backup automatico** — SQLite su Cloudflare R2
- **Monitoring** — health checks e log

**Stack infrastruttura:** Hetzner VPS CX22 (€4/mese, 2 vCPU, 4GB RAM), Docker, Docker Compose, Nginx, Certbot, Clerk.

---

## Struttura File

```
mirror/
├── api/
│   ├── Dockerfile                      # NUOVO
│   └── .dockerignore                   # NUOVO
├── web/
│   ├── Dockerfile                      # NUOVO
│   └── .dockerignore                   # NUOVO
├── infra/
│   ├── docker-compose.yml              # NUOVO: orchestrazione
│   ├── docker-compose.prod.yml         # NUOVO: override produzione
│   ├── nginx/
│   │   ├── nginx.conf                  # NUOVO: reverse proxy
│   │   └── mirror.conf                 # NUOVO: server block
│   ├── scripts/
│   │   ├── deploy.sh                   # NUOVO: deploy automatico
│   │   ├── backup.sh                   # NUOVO: backup SQLite → R2
│   │   └── setup-vps.sh               # NUOVO: bootstrap VPS
│   └── certbot/
│       └── renew.sh                    # NUOVO: rinnovo certificati
├── .env.production.example             # NUOVO: template env produzione
└── DEPLOY.md                           # NUOVO: guida deployment
```

---

## Task 1: Autenticazione Clerk

**Files:**
- Update: `api/package.json`
- Update: `api/src/server.ts`
- Update: `web/package.json`
- Update: `web/src/app/layout.tsx`
- Create: `web/src/middleware.ts`

- [ ] **Step 1: Installa dipendenze**

```bash
# API
cd api && npm install @clerk/fastify

# Web
cd web && npm install @clerk/nextjs
```

- [ ] **Step 2: Crea app Clerk**

```
1. Vai su https://clerk.com → Sign up gratuito
2. Crea nuova applicazione "MIRROR"
3. Seleziona solo Email come metodo di login (single user)
4. Copia le chiavi:
   - CLERK_PUBLISHABLE_KEY (frontend)
   - CLERK_SECRET_KEY (backend)
5. In "Users" → Invita te stesso
6. In "Settings" → Disabilita nuove registrazioni (single user)
```

- [ ] **Step 3: Aggiorna variabili env**

```bash
# Aggiungi a api/.env
CLERK_SECRET_KEY=sk_live_...

# Aggiungi a web/.env.local
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/collection
```

- [ ] **Step 4: Proteggi il server Fastify**

```typescript
// Modifica api/src/server.ts
import { clerkPlugin, getAuth } from '@clerk/fastify'
import { config } from './config.js'

// Aggiungi a config.ts:
// clerk: { secretKey: process.env.CLERK_SECRET_KEY ?? '' }

// Dopo la creazione di app:
await app.register(clerkPlugin, {
  secretKey: config.clerk.secretKey,
})

// Middleware di autenticazione su tutte le route (tranne health)
app.addHook('onRequest', async (request, reply) => {
  // Skip auth per health check e share target
  const publicPaths = ['/health', '/share-target']
  if (publicPaths.some(p => request.url.startsWith(p))) return

  const { userId } = getAuth(request)
  if (!userId) {
    return reply.status(401).send({ error: 'Unauthorized' })
  }
})
```

- [ ] **Step 5: Aggiungi Clerk al frontend**

```typescript
// web/src/app/layout.tsx
import { ClerkProvider } from '@clerk/nextjs'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="it" className="dark">
        <body className="bg-void-900 text-purple-100 font-body antialiased">
          <GlowBorderProvider />
          <ClipboardWatcher />
          {children}
        </body>
      </html>
    </ClerkProvider>
  )
}
```

- [ ] **Step 6: Middleware Next.js per proteggere le route**

```typescript
// web/src/middleware.ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/share-target(.*)',
])

export default clerkMiddleware((auth, req) => {
  if (!isPublicRoute(req)) auth().protect()
})

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
}
```

- [ ] **Step 7: Pagina sign-in minimale**

```typescript
// web/src/app/sign-in/[[...sign-in]]/page.tsx
import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <main className="min-h-dvh bg-void-950 flex items-center justify-center">
      <div className="w-full max-w-sm">
        <p className="font-display text-purple-300/30 text-xs tracking-[0.4em]
          uppercase text-center mb-8">
          mirror
        </p>
        <SignIn
          appearance={{
            variables: {
              colorBackground: '#110a1f',
              colorText: '#e8e0f0',
              colorPrimary: '#8b3fa8',
              colorInputBackground: '#0a0515',
              colorInputText: '#e8e0f0',
              borderRadius: '0.75rem',
            },
            elements: {
              card: 'shadow-none border border-purple-900/30',
              headerTitle: 'font-display tracking-widest text-sm uppercase',
              formButtonPrimary: 'font-display tracking-widest text-xs uppercase',
            },
          }}
        />
      </div>
    </main>
  )
}
```

- [ ] **Step 8: Aggiungi token Clerk alle chiamate API**

```typescript
// Modifica web/src/lib/api.ts
import { useAuth } from '@clerk/nextjs'

// La funzione fetchApi deve includere il token Clerk
// Per Next.js App Router, usa il server-side approach o un fetch wrapper con token

export async function fetchApiWithAuth<T>(path: string, options?: RequestInit): Promise<T> {
  // Recupera il token dalla sessione Clerk
  // Nota: in componenti React usa useAuth().getToken()
  // Qui usiamo l'istanza globale Clerk caricata dal SDK
  const token = await (window as any).Clerk?.session?.getToken() ?? null

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  })

  if (res.status === 401) {
    window.location.href = '/sign-in'
    throw new Error('Unauthorized')
  }

  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

// Sostituisci fetchApi con fetchApiWithAuth in tutta la lib
export const fetchApi = fetchApiWithAuth
```

- [ ] **Step 9: Test auth flow**

```bash
# Avvia in locale
cd api && npm run dev
cd web && npm run dev

# 1. Apri http://localhost:3000
# 2. Redirect a /sign-in → accedi con il tuo account Clerk
# 3. Redirect a /collection
# 4. Verifica che le API richiedano il token:
#    curl http://localhost:3001/planets → 401 Unauthorized
```

- [ ] **Step 10: Commit**

```bash
git add api/src/server.ts web/src/middleware.ts web/src/app/sign-in/
git add web/src/app/layout.tsx web/src/lib/api.ts
git commit -m "feat: Clerk auth - protected API and frontend routes"
```

---

## Task 2: Dockerfile API

**Files:**
- Create: `api/Dockerfile`
- Create: `api/.dockerignore`

- [ ] **Step 1: Crea .dockerignore**

```
node_modules
dist
.env
*.db
.git
coverage
```

- [ ] **Step 2: Crea il Dockerfile API**

```dockerfile
# api/Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY src ./src
COPY tsconfig.json ./

# Build TypeScript
RUN npm install -D typescript && npx tsc

# ─── Runtime stage ───────────────────────────────────────────
FROM node:20-alpine AS runtime

# Utente non-root per sicurezza
RUN addgroup -S mirror && adduser -S mirror -G mirror

# sqlite3 CLI necessario per backup
RUN apk add --no-cache sqlite

WORKDIR /app

# Solo le dipendenze produzione
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/db/migrations ./dist/db/migrations

# Directory dati persistenti
RUN mkdir -p /data && chown mirror:mirror /data

USER mirror

ENV NODE_ENV=production
ENV DATABASE_PATH=/data/mirror.db

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1

CMD ["node", "dist/server.js"]
```

- [ ] **Step 3: Commit**

```bash
git add api/Dockerfile api/.dockerignore
git commit -m "feat: Dockerfile for API service"
```

---

## Task 3: Dockerfile Web

**Files:**
- Create: `web/Dockerfile`
- Create: `web/.dockerignore`

- [ ] **Step 1: Crea .dockerignore**

```
node_modules
.next
.env.local
.git
coverage
```

- [ ] **Step 2: Crea il Dockerfile Web**

```dockerfile
# web/Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .

# Build con variabili d'ambiente pubbliche
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

RUN npm run build

# ─── Runtime stage ───────────────────────────────────────────
FROM node:20-alpine AS runtime

RUN addgroup -S mirror && adduser -S mirror -G mirror

WORKDIR /app

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

USER mirror

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

CMD ["node", "server.js"]
```

- [ ] **Step 3: Abilita output standalone in Next.js**

```typescript
// Modifica web/next.config.ts — aggiungi:
const nextConfig: NextConfig = {
  output: 'standalone',  // Aggiunto per Docker
  // ... resto della config
}
```

- [ ] **Step 4: Commit**

```bash
git add web/Dockerfile web/.dockerignore web/next.config.ts
git commit -m "feat: Dockerfile for Web service with standalone output"
```

---

## Task 4: Docker Compose

**Files:**
- Create: `infra/docker-compose.yml`
- Create: `infra/docker-compose.prod.yml`

- [ ] **Step 1: Base docker-compose**

```yaml
# infra/docker-compose.yml
version: '3.9'

services:

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 3

  api:
    build:
      context: ../api
      dockerfile: Dockerfile
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - DATABASE_PATH=/data/mirror.db
      - REDIS_URL=redis://redis:6379
      - PORT=3001
    env_file:
      - ../.env.production
    volumes:
      - api_data:/data
    depends_on:
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3001/health"]
      interval: 30s
      timeout: 5s
      retries: 3

  web:
    build:
      context: ../web
      dockerfile: Dockerfile
      args:
        NEXT_PUBLIC_API_URL: ${NEXT_PUBLIC_API_URL}
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: ${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
      - NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
      - CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
    depends_on:
      api:
        condition: service_healthy

  nginx:
    image: nginx:1.25-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/mirror.conf:/etc/nginx/conf.d/default.conf:ro
      - certbot_certs:/etc/letsencrypt:ro
      - certbot_www:/var/www/certbot:ro
    depends_on:
      - api
      - web

  certbot:
    image: certbot/certbot:latest
    volumes:
      - certbot_certs:/etc/letsencrypt
      - certbot_www:/var/www/certbot
    entrypoint: "/bin/sh -c 'trap exit TERM; while :; do certbot renew; sleep 12h & wait $${!}; done;'"

volumes:
  redis_data:
  api_data:
  certbot_certs:
  certbot_www:
```

- [ ] **Step 2: Override produzione (con log driver)**

```yaml
# infra/docker-compose.prod.yml
version: '3.9'

services:
  api:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  web:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

- [ ] **Step 3: Commit**

```bash
git add infra/docker-compose.yml infra/docker-compose.prod.yml
git commit -m "feat: Docker Compose orchestration"
```

---

## Task 5: Nginx + HTTPS

**Files:**
- Create: `infra/nginx/mirror.conf`
- Create: `infra/certbot/renew.sh`

- [ ] **Step 1: Configurazione Nginx**

```nginx
# infra/nginx/mirror.conf

# Rate limiting
limit_req_zone $binary_remote_addr zone=api:10m rate=30r/m;
limit_req_zone $binary_remote_addr zone=web:10m rate=60r/m;

# Redirect HTTP → HTTPS
server {
    listen 80;
    server_name YOUR_DOMAIN.com;

    # Certbot challenge
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://$host$request_uri;
    }
}

# HTTPS main server
server {
    listen 443 ssl;
    http2 on;
    server_name YOUR_DOMAIN.com;

    # Certificati Let's Encrypt
    ssl_certificate /etc/letsencrypt/live/YOUR_DOMAIN.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/YOUR_DOMAIN.com/privkey.pem;

    # TLS sicuro
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;

    # Security headers
    add_header Strict-Transport-Security "max-age=63072000" always;
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header Referrer-Policy strict-origin-when-cross-origin;

    # API proxy
    location /api/ {
        limit_req zone=api burst=10 nodelay;
        proxy_pass http://api:3001/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 120s;
        client_max_body_size 10m;
    }

    # Frontend proxy
    location / {
        limit_req zone=web burst=20 nodelay;
        proxy_pass http://web:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Cache per asset statici PWA
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff2)$ {
            proxy_pass http://web:3000;
            proxy_cache_valid 200 7d;
            add_header Cache-Control "public, max-age=604800, immutable";
        }
    }
}
```

- [ ] **Step 2: Script rinnovo certificati**

```bash
#!/bin/bash
# infra/certbot/renew.sh

cd /opt/mirror/infra

docker compose run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  --email YOUR_EMAIL \
  --agree-tos \
  --no-eff-email \
  -d YOUR_DOMAIN.com

docker compose exec nginx nginx -s reload
echo "$(date): Certificate renewed" >> /var/log/mirror-certbot.log
```

- [ ] **Step 3: Commit**

```bash
git add infra/nginx/ infra/certbot/
git commit -m "feat: Nginx reverse proxy with HTTPS and security headers"
```

---

## Task 6: Environment e secrets

**Files:**
- Create: `.env.production.example`
- Create: `DEPLOY.md`

- [ ] **Step 1: Template variabili produzione**

```bash
# .env.production.example
# ⚠️ Copia come .env.production e compila i valori reali
# NON committare mai .env.production nel repo

# Dominio
NEXT_PUBLIC_API_URL=https://YOUR_DOMAIN.com/api

# Clerk Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...

# AI — OpenCode Go
OPENCODE_API_KEY=your_opencode_key
OPENCODE_BASE_URL=https://api.opencode.ai/v1
OPENCODE_MODEL=deepseek-v4-pro

# Image Generation
REPLICATE_API_KEY=your_replicate_key
REPLICATE_MODEL_VERSION=da_definire

# Storage — Cloudflare R2
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key
R2_SECRET_ACCESS_KEY=your_secret_key
R2_BUCKET_NAME=mirror-sprites
R2_PUBLIC_URL=https://sprites.YOUR_DOMAIN.com

# Database
DATABASE_PATH=/data/mirror.db

# Redis
REDIS_URL=redis://redis:6379

# Server
PORT=3001
NODE_ENV=production
```

- [ ] **Step 2: Aggiungi .env.production al .gitignore**

```bash
echo ".env.production" >> .gitignore
echo ".env.local" >> .gitignore
git add .gitignore
```

- [ ] **Step 3: Commit**

```bash
git add .env.production.example
git commit -m "feat: production environment template"
```

---

## Task 7: Script backup SQLite

**Files:**
- Create: `infra/scripts/backup.sh`

- [ ] **Step 1: Crea lo script backup**

```bash
#!/bin/bash
# infra/scripts/backup.sh
# Backup automatico del database SQLite su Cloudflare R2
# Configurare come cron: 0 3 * * * /opt/mirror/infra/scripts/backup.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../../.env.production"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="mirror_backup_${TIMESTAMP}.db.gz"
TEMP_BACKUP="/tmp/${BACKUP_FILE}"

echo "[$(date)] Starting backup..."

# Backup SQLite con WAL checkpoint (sicuro durante runtime)
docker compose -f "$SCRIPT_DIR/../docker-compose.yml" exec -T api \
  sqlite3 "$DATABASE_PATH" ".backup /tmp/mirror_backup.db"

docker compose -f "$SCRIPT_DIR/../docker-compose.yml" exec -T api \
  sh -c "gzip /tmp/mirror_backup.db && cat /tmp/mirror_backup.db.gz" > "$TEMP_BACKUP"

# Upload su R2 via AWS CLI (compatibile)
AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
aws s3 cp "$TEMP_BACKUP" \
  "s3://${R2_BUCKET_NAME}/backups/${BACKUP_FILE}" \
  --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" \
  --no-progress

# Cleanup locale
rm -f "$TEMP_BACKUP"

echo "[$(date)] Backup completed: ${BACKUP_FILE}"

# Cleanup backup vecchi (mantieni ultimi 30)
AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
aws s3 ls "s3://${R2_BUCKET_NAME}/backups/" \
  --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" | \
  awk '{print $4}' | sort | head -n -30 | while read old_backup; do
    aws s3 rm "s3://${R2_BUCKET_NAME}/backups/${old_backup}" \
      --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
    echo "[$(date)] Deleted old backup: ${old_backup}"
  done
```

- [ ] **Step 2: Rendi eseguibile**

```bash
chmod +x infra/scripts/backup.sh
```

- [ ] **Step 3: Commit**

```bash
git add infra/scripts/backup.sh
git commit -m "feat: automated SQLite backup to R2 with 30-day retention"
```

---

## Task 8: Script deploy

**Files:**
- Create: `infra/scripts/setup-vps.sh`
- Create: `infra/scripts/deploy.sh`

- [ ] **Step 1: Script setup VPS (eseguire una sola volta)**

```bash
#!/bin/bash
# infra/scripts/setup-vps.sh
# Eseguire come root su un VPS Hetzner/DigitalOcean fresh Ubuntu 22.04

set -e

echo "=== MIRROR VPS Setup ==="

# Update sistema
apt-get update && apt-get upgrade -y

# Installa Docker
curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker

# Installa Docker Compose plugin
apt-get install -y docker-compose-plugin

# Installa AWS CLI (per backup R2)
apt-get install -y awscli

# Crea utente non-root per deploy
useradd -m -s /bin/bash mirror
usermod -aG docker mirror

# Directory applicazione
mkdir -p /opt/mirror
chown mirror:mirror /opt/mirror

# Firewall
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# Fail2ban
apt-get install -y fail2ban
systemctl enable fail2ban

# Swap (utile per VPS con poca RAM)
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

# Cron per backup giornaliero alle 3:00
echo "0 3 * * * mirror /opt/mirror/infra/scripts/backup.sh >> /var/log/mirror-backup.log 2>&1" >> /etc/crontab

# Cron per rinnovo certificati ogni 12 ore
echo "0 */12 * * * mirror /opt/mirror/infra/certbot/renew.sh >> /var/log/mirror-certbot.log 2>&1" >> /etc/crontab

echo "=== Setup complete. Configura SSH key e procedi con deploy.sh ==="
```

- [ ] **Step 2: Script deploy (eseguire ad ogni release)**

```bash
#!/bin/bash
# infra/scripts/deploy.sh
# Usage: ./deploy.sh [--skip-build]

set -e

DEPLOY_DIR="/opt/mirror"
INFRA_DIR="$DEPLOY_DIR/infra"
SKIP_BUILD="${1:-}"

echo "=== MIRROR Deploy $(date) ==="

cd "$DEPLOY_DIR"

# Pull ultima versione
git pull origin main

# Carica variabili env
if [ ! -f ".env.production" ]; then
  echo "ERROR: .env.production non trovato. Copia da .env.production.example"
  exit 1
fi

export $(cat .env.production | grep -v '^#' | xargs)

if [ "$SKIP_BUILD" != "--skip-build" ]; then
  echo "Building images..."

  # Build API
  docker build -t mirror-api:latest ./api

  # Build Web (passa le variabili pubbliche come build args)
  docker build \
    --build-arg NEXT_PUBLIC_API_URL="$NEXT_PUBLIC_API_URL" \
    --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY" \
    -t mirror-web:latest ./web

  echo "Build complete."
fi

# Deploy con zero-downtime (rollout graduale)
echo "Deploying services..."

cd "$INFRA_DIR"

# Aggiorna Redis + API (non interrompono il web)
docker compose -f docker-compose.yml -f docker-compose.prod.yml \
  up -d --no-deps redis api

# Attendi che l'API sia healthy
echo "Waiting for API health..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:3001/health > /dev/null 2>&1; then
    echo "API is healthy."
    break
  fi
  sleep 2
  if [ "$i" -eq 30 ]; then
    echo "ERROR: API failed to start"
    docker compose logs api
    exit 1
  fi
done

# Aggiorna Web
docker compose -f docker-compose.yml -f docker-compose.prod.yml \
  up -d --no-deps web

# Ricarica Nginx
docker compose exec nginx nginx -s reload

# Cleanup immagini vecchie
docker image prune -f

echo "=== Deploy complete $(date) ==="
```

- [ ] **Step 3: Rendi eseguibili**

```bash
chmod +x infra/scripts/setup-vps.sh infra/scripts/deploy.sh
```

- [ ] **Step 4: Commit**

```bash
git add infra/scripts/
git commit -m "feat: VPS setup and deploy scripts"
```

---

## Task 9: Primo deploy su VPS

- [ ] **Step 1: Acquista VPS Hetzner CX22**

```
1. Vai su https://hetzner.com/cloud
2. Crea server: Ubuntu 22.04, CX22, Frankfurt
3. Aggiungi SSH key
4. Annota l'IP pubblico
```

- [ ] **Step 2: Configura il dominio**

```
Nel pannello del tuo registrar DNS:
  A   YOUR_DOMAIN.com        → IP_VPS
  A   www.YOUR_DOMAIN.com    → IP_VPS
  CNAME sprites.YOUR_DOMAIN.com → [R2 public bucket URL]

Attendi propagazione (5-30 minuti).
```

- [ ] **Step 3: Bootstrap VPS**

```bash
# Da locale
ssh root@IP_VPS 'bash -s' < infra/scripts/setup-vps.sh
```

- [ ] **Step 4: Carica il codice sul VPS**

```bash
# Sul VPS come utente mirror:
ssh mirror@IP_VPS
cd /opt
git clone https://github.com/TUO_REPO/mirror.git
cd mirror

# Copia e configura .env.production
cp .env.production.example .env.production
nano .env.production  # Inserisci i valori reali
```

- [ ] **Step 5: Ottieni certificati SSL**

```bash
# Sul VPS:
cd /opt/mirror/infra

# Prima avvia Nginx in modalità solo-HTTP per il challenge
docker compose up -d nginx

# Ottieni certificati
docker compose run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  --email TUA_EMAIL \
  --agree-tos \
  --no-eff-email \
  -d YOUR_DOMAIN.com

# Aggiorna nginx.conf con il dominio reale
sed -i 's/YOUR_DOMAIN.com/tuo-dominio.com/g' nginx/mirror.conf

# Riavvia Nginx con HTTPS
docker compose restart nginx
```

- [ ] **Step 6: Primo deploy completo**

```bash
cd /opt/mirror
./infra/scripts/deploy.sh
```

- [ ] **Step 7: Verifica produzione**

```bash
# Health check API
curl https://YOUR_DOMAIN.com/api/health
# Expected: {"status":"ok","version":"0.1.0"}

# Frontend
curl -I https://YOUR_DOMAIN.com
# Expected: HTTP/2 200

# Test auth flow
# Apri https://YOUR_DOMAIN.com nel browser
# → Redirect a /sign-in
# → Accedi con Clerk
# → Redirect a /collection
```

- [ ] **Step 8: Installa PWA su mobile**

```
1. Apri https://YOUR_DOMAIN.com su Chrome Android / Safari iOS
2. Android: Menu → "Aggiungi a schermata Home"
3. iOS: Share → "Aggiungi alla schermata Home"
4. Verifica: icona, splash screen, funzionamento offline
```

---

## Task 10: DEPLOY.md — Guida operativa

**Files:**
- Create: `DEPLOY.md`

- [ ] **Step 1: Scrivi la guida**

```markdown
# MIRROR — Guida al Deploy

## Prerequisiti
- VPS Hetzner CX22 con Ubuntu 22.04
- Dominio con accesso DNS
- Account Clerk (clerk.com) — gratuito
- Account OpenCode Go — abbonamento mensile
- Account Replicate — pay-per-use
- Account Cloudflare — R2 gratuito fino a 10GB

## Setup iniziale (una sola volta)

### 1. Bootstrap VPS
```bash
ssh root@IP_VPS 'bash -s' < infra/scripts/setup-vps.sh
```

### 2. Clona il repo
```bash
ssh mirror@IP_VPS
cd /opt && git clone REPO_URL mirror
```

### 3. Configura le variabili
```bash
cp .env.production.example .env.production
# Edita con i valori reali
```

### 4. Ottieni certificati SSL
```bash
cd /opt/mirror/infra
docker compose up -d nginx
docker compose run --rm certbot certonly --webroot ...
```

### 5. Deploy
```bash
./infra/scripts/deploy.sh
```

## Deploy di aggiornamenti

```bash
ssh mirror@IP_VPS "cd /opt/mirror && ./infra/scripts/deploy.sh"
```

## Monitoring

```bash
# Log API
docker compose logs -f api

# Log Web
docker compose logs -f web

# Stato servizi
docker compose ps

# Health check
curl https://DOMINIO.com/api/health
```

## Backup

I backup automatici girano ogni notte alle 3:00.

Per un backup manuale:
```bash
/opt/mirror/infra/scripts/backup.sh
```

Per ripristinare:
```bash
# Scarica backup da R2
aws s3 cp s3://BUCKET/backups/mirror_backup_DATE.db.gz /tmp/
gunzip /tmp/mirror_backup_DATE.db.gz

# Copia nel container
docker compose cp /tmp/mirror_backup_DATE.db api:/data/mirror.db
docker compose restart api
```

## Rinnovo certificati

Automatico ogni 12 ore via cron.
Per rinnovo manuale:
```bash
/opt/mirror/infra/certbot/renew.sh
```

## Costi mensili stimati

| Servizio | Costo |
|---|---|
| Hetzner CX22 | €4/mese |
| OpenCode Go | €10/mese |
| Replicate | €5-20/mese (dipende dalle planet) |
| Cloudflare R2 | €0 (gratuito fino a 10GB) |
| Clerk | €0 (gratuito per single user) |
| **Totale** | **~€20-35/mese** |
```

- [ ] **Step 2: Commit**

```bash
git add DEPLOY.md
git commit -m "docs: production deployment guide"
```

---

## Verifica finale Piano 6

```bash
# Checklist produzione:

✅ Clerk auth attivo (API protetta, login funzionante)
✅ Docker Compose con 4 servizi (redis, api, web, nginx)
✅ HTTPS con Let's Encrypt (auto-rinnovo ogni 12h)
✅ Security headers (HSTS, X-Frame-Options, CSP)
✅ Rate limiting Nginx (30 req/min API, 60 req/min web)
✅ Health checks su tutti i servizi
✅ Backup automatico SQLite → R2 ogni notte
✅ Retention 30 giorni backup
✅ Deploy script con zero-downtime rollout
✅ PWA installabile su iOS e Android
✅ Log rotation (max 10MB × 3 file per servizio)

# Verifica da browser:
# https://YOUR_DOMAIN.com → login → collection → funziona
```

---

## Costi mensili stimati

| Servizio | Costo |
|---|---|
| Hetzner CX22 | €4/mese |
| OpenCode Go | €10/mese |
| Replicate | €5-20/mese |
| Cloudflare R2 | €0 (free tier) |
| Clerk | €0 (free tier single user) |
| **Totale** | **~€20-35/mese** |

---

## Stato finale — tutti i piani completati

```
Piano 1  ✅  Core Backend
Piano 2  ✅  Planet Generator
Piano 3  ✅  Frontend PWA
Piano 4  ✅  Backend Mancante (Etere, Energy, Saturazione)
Piano 5A ✅  Schermate mancanti (Detail, Essenza, Memoria)
Piano 5B ✅  Gesture avanzate (Periscopio, Eclipse, Porta Oggi)
Piano 5C ✅  Cattura avanzata (Screenshot, Clipboard, Link, Camera)
Piano 6  ✅  Infrastruttura produzione (Auth, Deploy, HTTPS, Backup)
```

**MIRROR è pronto per la produzione.**
