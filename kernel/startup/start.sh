#!/bin/bash
# IVANKO OS — Start everything
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "⬡ Starting IVANKO OS Engine..."

# 1. Start main engine
cd "$DIR"
nohup node ~/ivanko-os/kernel/engine/server.js > /tmp/engine.log 2>&1 &
ENGINE_PID=$!
echo "  Engine: PID $ENGINE_PID — localhost:18790"

# 2. Wait for engine to be ready
for i in {1..10}; do
  if curl -s http://localhost:18790/health > /dev/null 2>&1; then
    echo "  Engine: Ready"
    break
  fi
  sleep 1
done

# 3. Start quotes bot
BOT_TOKEN="${IVANKO_BOT_TOKEN:-}"
if [ -n "$BOT_TOKEN" ]; then
  nohup node ~/ivanko-os/kernel/engine/quotes-bot.js 18790 > /tmp/quotes-bot.log 2>&1 &
  BOT_PID=$!
  echo "  Quotes Bot: PID $BOT_PID"
else
  echo "  Quotes Bot: SKIPPED (set IVANKO_BOT_TOKEN)"
fi

echo ""
echo "  Logs:"
echo "    Engine:     tail -f /tmp/engine.log"
echo "    Quotes Bot: tail -f /tmp/quotes-bot.log"
echo ""
echo "⬡ Ready."
