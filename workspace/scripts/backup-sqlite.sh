#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_PATH="${IVANKO_DB_PATH:-$ROOT_DIR/data/ivanko-os.sqlite}"
BACKUP_DIR="${IVANKO_BACKUP_DIR:-$ROOT_DIR/backups/db}"
KEEP="${IVANKO_BACKUP_KEEP:-20}"
STAMP="$(date +%Y%m%d-%H%M%S)"
TARGET="$BACKUP_DIR/ivanko-os-$STAMP.sqlite"

mkdir -p "$BACKUP_DIR"

if [[ ! -f "$DB_PATH" ]]; then
  echo "BLOCKED: database not found: $DB_PATH" >&2
  exit 1
fi

sqlite3 "$DB_PATH" ".backup '$TARGET'"
sha256sum "$TARGET" > "$TARGET.sha256" 2>/dev/null || shasum -a 256 "$TARGET" > "$TARGET.sha256"

echo "Backup written: $TARGET"
echo "Checksum: $TARGET.sha256"

# Keep newest N sqlite backups and matching checksums.
find "$BACKUP_DIR" -maxdepth 1 -name 'ivanko-os-*.sqlite' -type f | sort -r | tail -n +$((KEEP + 1)) | while IFS= read -r old; do
  [[ -n "$old" ]] || continue
  rm -f "$old" "$old.sha256"
done
