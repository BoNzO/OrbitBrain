#!/bin/bash
set -e

DEPLOY_DIR="/opt/mirror"
INFRA_DIR="$DEPLOY_DIR/infra"
SKIP_BUILD="${1:-}"

echo "=== MIRROR Deploy $(date) ==="

cd "$DEPLOY_DIR"

git pull origin main

if [ ! -f ".env.production" ]; then
  echo "ERROR: .env.production non trovato. Copia da .env.production.example"
  exit 1
fi

export $(cat .env.production | grep -v '^#' | xargs)

if [ "$SKIP_BUILD" != "--skip-build" ]; then
  echo "Building images..."

  docker build -t mirror-api:latest ./api

  docker build \
    --build-arg NEXT_PUBLIC_API_URL="$NEXT_PUBLIC_API_URL" \
    --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY" \
    -t mirror-web:latest ./web

  echo "Build complete."
fi

echo "Deploying services..."

cd "$INFRA_DIR"

docker compose -f docker-compose.yml -f docker-compose.prod.yml \
  up -d --no-deps redis api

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

docker compose -f docker-compose.yml -f docker-compose.prod.yml \
  up -d --no-deps web

docker compose exec nginx nginx -s reload

docker image prune -f

echo "=== Deploy complete $(date) ==="
