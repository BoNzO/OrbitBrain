# MIRROR — Guida al Deploy

## Prerequisiti

- VPS Hetzner CX22 con Ubuntu 22.04
- Dominio con accesso DNS
- Account Clerk (clerk.com) — gratuito
- Account OpenCode Go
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
docker compose logs -f api
docker compose logs -f web
curl https://DOMINIO.com/api/health
```

## Backup

I backup automatici girano ogni notte alle 3:00.

Per ripristinare:

```bash
aws s3 cp s3://BUCKET/backups/mirror_backup_DATE.db.gz /tmp/
gunzip /tmp/mirror_backup_DATE.db.gz
docker compose cp /tmp/mirror_backup_DATE.db api:/data/mirror.db
docker compose restart api
```

## Costi mensili stimati

| Servizio      | Costo                      |
| ------------- | -------------------------- |
| Hetzner CX22  | €4/mese                    |
| OpenCode Go   | €10/mese                   |
| Replicate     | €5-20/mese                 |
| Cloudflare R2 | €0 (free tier)             |
| Clerk         | €0 (free tier single user) |
| **Totale**    | **~€20-35/mese**           |
