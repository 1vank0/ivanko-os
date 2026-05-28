#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_DIR="$ROOT_DIR/data"
RUN_DIR="$DATA_DIR/run"
LOG_DIR="$ROOT_DIR/logs"
DB_PATH="${IVANKO_DB_PATH:-$DATA_DIR/ivanko-os.sqlite}"
API_HOST="${API_HOST:-127.0.0.1}"
API_PORT="${PORT:-18891}"
WEB_HOST="${WEB_HOST:-127.0.0.1}"
WEB_PORT="${WEB_PORT:-18892}"
API_URL="http://$API_HOST:$API_PORT"
WEB_URL="http://$WEB_HOST:$WEB_PORT"
API_PID="$RUN_DIR/api.pid"
WEB_PID="$RUN_DIR/web.pid"

mkdir -p "$DATA_DIR" "$RUN_DIR" "$LOG_DIR"

usage() {
  cat <<USAGE
IVANKO OS local service manager

Usage: bash scripts/local-services.sh <start|stop|status|restart>

Environment overrides:
  IVANKO_DB_PATH   SQLite path. Default: $DATA_DIR/ivanko-os.sqlite
  API_HOST         API bind host. Default: 127.0.0.1
  PORT             API port. Default: 18891
  WEB_HOST         Web bind host. Default: 127.0.0.1
  WEB_PORT         Web port. Default: 18892

URLs:
  API: $API_URL
  Web: $WEB_URL
USAGE
}

pid_alive() {
  local pid_file="$1"
  [[ -f "$pid_file" ]] || return 1
  local pid
  pid="$(cat "$pid_file" 2>/dev/null || true)"
  [[ -n "$pid" ]] || return 1
  kill -0 "$pid" 2>/dev/null
}

http_ok() {
  local url="$1"
  curl -fsS --max-time 2 "$url" >/dev/null 2>&1
}

wait_for_http() {
  local label="$1"
  local url="$2"
  local log_file="$3"
  local deadline=$((SECONDS + 12))
  until http_ok "$url"; do
    if (( SECONDS >= deadline )); then
      echo "BLOCKED: $label did not become healthy at $url" >&2
      echo "Last log lines from $log_file:" >&2
      tail -40 "$log_file" >&2 || true
      exit 1
    fi
    sleep 0.25
  done
}

start_api() {
  bash "$ROOT_DIR/scripts/init-dev-db.sh" >/dev/null

  if http_ok "$API_URL/health"; then
    echo "API already healthy: $API_URL/health"
    return
  fi
  if pid_alive "$API_PID"; then
    echo "Removing stale API pid file: $API_PID"
    rm -f "$API_PID"
  fi

  echo "Starting API on $API_URL"
  (
    cd "$ROOT_DIR"
    IVANKO_DB_PATH="$DB_PATH" API_HOST="$API_HOST" PORT="$API_PORT" \
      nohup node apps/api/src/server.mjs > "$LOG_DIR/api.log" 2>&1 &
    echo $! > "$API_PID"
  )
  wait_for_http "API" "$API_URL/health" "$LOG_DIR/api.log"
  echo "API healthy: $API_URL/health"
}

start_web() {
  if http_ok "$WEB_URL"; then
    echo "Web already healthy: $WEB_URL"
    return
  fi
  if pid_alive "$WEB_PID"; then
    echo "Removing stale web pid file: $WEB_PID"
    rm -f "$WEB_PID"
  fi

  echo "Starting web UI on $WEB_URL"
  (
    cd "$ROOT_DIR"
    nohup python3 -m http.server "$WEB_PORT" --bind "$WEB_HOST" --directory apps/web > "$LOG_DIR/web.log" 2>&1 &
    echo $! > "$WEB_PID"
  )
  wait_for_http "Web UI" "$WEB_URL" "$LOG_DIR/web.log"
  echo "Web UI healthy: $WEB_URL"
}

stop_one() {
  local label="$1"
  local pid_file="$2"
  if ! [[ -f "$pid_file" ]]; then
    echo "$label not managed by this script: no pid file"
    return
  fi
  local pid
  pid="$(cat "$pid_file" 2>/dev/null || true)"
  if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
    echo "Stopping $label pid $pid"
    kill "$pid" 2>/dev/null || true
    local deadline=$((SECONDS + 5))
    while kill -0 "$pid" 2>/dev/null && (( SECONDS < deadline )); do sleep 0.2; done
    if kill -0 "$pid" 2>/dev/null; then
      echo "Force stopping $label pid $pid"
      kill -9 "$pid" 2>/dev/null || true
    fi
  else
    echo "$label pid not running"
  fi
  rm -f "$pid_file"
}

status() {
  local api_state="down"
  local web_state="down"
  http_ok "$API_URL/health" && api_state="healthy"
  http_ok "$WEB_URL" && web_state="healthy"
  echo "API: $api_state ($API_URL/health)"
  if pid_alive "$API_PID"; then echo "API pid: $(cat "$API_PID")"; fi
  echo "Web: $web_state ($WEB_URL)"
  if pid_alive "$WEB_PID"; then echo "Web pid: $(cat "$WEB_PID")"; fi
  echo "Database: $DB_PATH"
  echo "Logs: $LOG_DIR/api.log, $LOG_DIR/web.log"
}

case "${1:-}" in
  start)
    start_api
    start_web
    status
    ;;
  stop)
    stop_one "web" "$WEB_PID"
    stop_one "api" "$API_PID"
    ;;
  status)
    status
    ;;
  restart)
    "$0" stop
    "$0" start
    ;;
  *)
    usage
    exit 2
    ;;
esac
