#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_PATH="${IVANKO_DB_PATH:-$ROOT_DIR/data/ivanko-os.sqlite}"
mkdir -p "$(dirname "$DB_PATH")"
sqlite3 "$DB_PATH" < "$ROOT_DIR/db/migrations/0001_phase1_foundation.sql"
echo "Initialized IVANKO OS database: $DB_PATH"
