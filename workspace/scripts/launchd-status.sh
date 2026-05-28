#!/usr/bin/env bash
set -euo pipefail

for label in ai.ivanko.os.api ai.ivanko.os.web; do
  echo "== $label =="
  launchctl print "gui/$(id -u)/$label" 2>/dev/null | sed -n '1,40p' || echo "not loaded"
done
