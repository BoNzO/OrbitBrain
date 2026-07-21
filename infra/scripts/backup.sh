#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../../.env.production"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="mirror_backup_${TIMESTAMP}.db.gz"
TEMP_BACKUP="/tmp/${BACKUP_FILE}"

echo "[$(date)] Starting backup..."

docker compose -f "$SCRIPT_DIR/../docker-compose.yml" exec -T api \
  sqlite3 "$DATABASE_PATH" ".backup /tmp/mirror_backup.db"

docker compose -f "$SCRIPT_DIR/../docker-compose.yml" exec -T api \
  sh -c "gzip /tmp/mirror_backup.db && cat /tmp/mirror_backup.db.gz" > "$TEMP_BACKUP"

AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
aws s3 cp "$TEMP_BACKUP" \
  "s3://${R2_BUCKET_NAME}/backups/${BACKUP_FILE}" \
  --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" \
  --no-progress

rm -f "$TEMP_BACKUP"

echo "[$(date)] Backup completed: ${BACKUP_FILE}"

AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
aws s3 ls "s3://${R2_BUCKET_NAME}/backups/" \
  --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" | \
  awk '{print $4}' | sort | head -n -30 | while read old_backup; do
    aws s3 rm "s3://${R2_BUCKET_NAME}/backups/${old_backup}" \
      --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
    echo "[$(date)] Deleted old backup: ${old_backup}"
  done
