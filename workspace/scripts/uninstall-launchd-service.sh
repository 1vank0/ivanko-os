#!/usr/bin/env bash
set -euo pipefail

LAUNCH_DIR="$HOME/Library/LaunchAgents"
API_LABEL="ai.ivanko.os.api"
WEB_LABEL="ai.ivanko.os.web"
API_PLIST="$LAUNCH_DIR/$API_LABEL.plist"
WEB_PLIST="$LAUNCH_DIR/$WEB_LABEL.plist"

launchctl bootout "gui/$(id -u)" "$API_PLIST" >/dev/null 2>&1 || true
launchctl bootout "gui/$(id -u)" "$WEB_PLIST" >/dev/null 2>&1 || true
rm -f "$API_PLIST" "$WEB_PLIST"

echo "Uninstalled launchd services: $API_LABEL, $WEB_LABEL"
