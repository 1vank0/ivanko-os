#!/bin/bash
# IVANKO OS — Start Gateway
echo "Starting IVANKO OS Gateway..."
export ANTHROPIC_API_KEY="$(grep ANTHROPIC_API_KEY ~/.bashrc ~/.zshrc 2>/dev/null | tail -1 | cut -d'"' -f2)"
openclaw gateway --port 18789 --verbose
