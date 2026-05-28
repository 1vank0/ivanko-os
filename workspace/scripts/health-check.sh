#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_DIR="$ROOT_DIR/data"
LOG_DIR="$ROOT_DIR/logs"
DB_PATH="${IVANKO_DB_PATH:-$DATA_DIR/ivanko-os.sqlite}"
API_HOST="${API_HOST:-127.0.0.1}"
API_PORT="${PORT:-18891}"
WEB_HOST="${WEB_HOST:-127.0.0.1}"
WEB_PORT="${WEB_PORT:-18892}"
API_URL="http://$API_HOST:$API_PORT"
WEB_URL="http://$WEB_HOST:$WEB_PORT"

status=0
check() {
  local label="$1"
  shift
  if "$@" >/dev/null 2>&1; then
    echo "OK: $label"
  else
    echo "FAIL: $label"
    status=1
  fi
}

mkdir -p "$DATA_DIR" "$LOG_DIR"

check "api health $API_URL/health" curl -fsS --max-time 3 "$API_URL/health"
check "web ui $WEB_URL" curl -fsS --max-time 3 "$WEB_URL"
check "database readable $DB_PATH" sqlite3 "$DB_PATH" "SELECT count(*) FROM sqlite_master;"
check "logs writable $LOG_DIR" bash -c "test -d '$LOG_DIR' && test -w '$LOG_DIR' && : > '$LOG_DIR/.health-write-test'"
rm -f "$LOG_DIR/.health-write-test" 2>/dev/null || true

if [[ "$status" -eq 0 ]]; then
  echo "HEALTHY: IVANKO OS local services passed checks"
else
  echo "UNHEALTHY: one or more IVANKO OS local service checks failed"
fi

exit "$status"
