#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAUNCH_DIR="$HOME/Library/LaunchAgents"
API_LABEL="ai.ivanko.os.api"
WEB_LABEL="ai.ivanko.os.web"
API_PLIST="$LAUNCH_DIR/$API_LABEL.plist"
WEB_PLIST="$LAUNCH_DIR/$WEB_LABEL.plist"
LOG_DIR="$ROOT_DIR/logs"
DATA_DIR="$ROOT_DIR/data"
DB_PATH="${IVANKO_DB_PATH:-$DATA_DIR/ivanko-os.sqlite}"
API_HOST="${API_HOST:-127.0.0.1}"
API_PORT="${PORT:-18891}"
WEB_HOST="${WEB_HOST:-127.0.0.1}"
WEB_PORT="${WEB_PORT:-18892}"
MODE="${1:-write}"

mkdir -p "$LAUNCH_DIR" "$LOG_DIR" "$DATA_DIR"

write_api_plist() {
  cat > "$API_PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$API_LABEL</string>
  <key>WorkingDirectory</key><string>$ROOT_DIR</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/env</string>
    <string>bash</string>
    <string>-lc</string>
    <string>IVANKO_DB_PATH='$DB_PATH' API_HOST='$API_HOST' PORT='$API_PORT' exec node apps/api/src/server.mjs</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOG_DIR/launchd-api.log</string>
  <key>StandardErrorPath</key><string>$LOG_DIR/launchd-api.err.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>IVANKO_DB_PATH</key><string>$DB_PATH</string>
    <key>API_HOST</key><string>$API_HOST</string>
    <key>PORT</key><string>$API_PORT</string>
  </dict>
</dict>
</plist>
PLIST
}

write_web_plist() {
  cat > "$WEB_PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$WEB_LABEL</string>
  <key>WorkingDirectory</key><string>$ROOT_DIR</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/env</string>
    <string>python3</string>
    <string>-m</string>
    <string>http.server</string>
    <string>$WEB_PORT</string>
    <string>--bind</string>
    <string>$WEB_HOST</string>
    <string>--directory</string>
    <string>apps/web</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOG_DIR/launchd-web.log</string>
  <key>StandardErrorPath</key><string>$LOG_DIR/launchd-web.err.log</string>
</dict>
</plist>
PLIST
}

bash "$ROOT_DIR/scripts/init-dev-db.sh" >/dev/null
write_api_plist
write_web_plist
plutil -lint "$API_PLIST" "$WEB_PLIST"

echo "Wrote launchd plists:"
echo "  $API_PLIST"
echo "  $WEB_PLIST"

if [[ "$MODE" == "load" ]]; then
  launchctl bootout "gui/$(id -u)" "$API_PLIST" >/dev/null 2>&1 || true
  launchctl bootout "gui/$(id -u)" "$WEB_PLIST" >/dev/null 2>&1 || true
  launchctl bootstrap "gui/$(id -u)" "$API_PLIST"
  launchctl bootstrap "gui/$(id -u)" "$WEB_PLIST"
  launchctl enable "gui/$(id -u)/$API_LABEL"
  launchctl enable "gui/$(id -u)/$WEB_LABEL"
  echo "Loaded launchd services. Run: npm run service:status"
else
  echo "Not loaded. To install + load: npm run service:install:load"
fi
