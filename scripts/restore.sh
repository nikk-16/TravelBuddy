#!/bin/bash
# Restore MySQL database from backup
# Usage: ./scripts/restore.sh /path/to/backup.sql.gz

set -euo pipefail

BACKUP_FILE="$1"
if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 /path/to/backup.sql.gz"
  exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Backup file not found: $BACKUP_FILE"
  exit 1
fi

source "$(dirname "${BASH_SOURCE[0]}")/../.env"

echo "WARNING: This will OVERWRITE the current database!"
read -rp "Type 'yes' to continue: " confirm
[ "$confirm" = "yes" ] || exit 1

echo "Restoring from $BACKUP_FILE..."
gunzip -c "$BACKUP_FILE" | docker exec -i tb_mysql mysql \
  -u tb_user \
  -p"${MYSQL_PASSWORD:-password}" \
  travelbuddy

echo "Restore complete!"
