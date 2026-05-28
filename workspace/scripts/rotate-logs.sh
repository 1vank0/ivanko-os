#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${IVANKO_LOG_DIR:-$ROOT_DIR/logs}"
MAX_BYTES="${IVANKO_LOG_MAX_BYTES:-1048576}"
KEEP="${IVANKO_LOG_KEEP:-5}"

mkdir -p "$LOG_DIR"

rotate_one() {
  local file="$1"
  [[ -f "$file" ]] || return 0
  local size
  size="$(wc -c < "$file" | tr -d ' ')"
  [[ "$size" -ge "$MAX_BYTES" ]] || return 0

  for ((i=KEEP; i>=1; i--)); do
    if [[ -f "$file.$i" ]]; then
      if [[ "$i" -eq "$KEEP" ]]; then
        rm -f "$file.$i"
      else
        mv "$file.$i" "$file.$((i + 1))"
      fi
    fi
  done
  mv "$file" "$file.1"
  : > "$file"
  echo "Rotated $file ($size bytes)"
}

rotate_one "$LOG_DIR/api.log"
rotate_one "$LOG_DIR/web.log"
rotate_one "$LOG_DIR/launchd-api.log"
rotate_one "$LOG_DIR/launchd-web.log"
