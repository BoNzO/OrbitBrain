#!/bin/bash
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
