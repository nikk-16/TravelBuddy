#!/bin/bash
# Backup MySQL database
# Usage: ./scripts/backup.sh
# Add to cron: 0 2 * * * /opt/travelbuddy/scripts/backup.sh

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/opt/travelbuddy/backups}"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/travelbuddy_$DATE.sql.gz"

source "$(dirname "${BASH_SOURCE[0]}")/../.env"

mkdir -p "$BACKUP_DIR"

echo "Creating backup: $BACKUP_FILE"
docker exec tb_mysql mysqldump \
  -u tb_user \
  -p"${MYSQL_PASSWORD:-password}" \
  --single-transaction \
  --quick \
  --lock-tables=false \
  travelbuddy | gzip > "$BACKUP_FILE"

echo "Backup complete: $BACKUP_FILE ($(du -sh "$BACKUP_FILE" | cut -f1))"

# Keep only last 7 daily backups
find "$BACKUP_DIR" -name "travelbuddy_*.sql.gz" -mtime +7 -delete
echo "Old backups cleaned up"
