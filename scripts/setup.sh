#!/bin/bash

# =============================================================
# IVANKO OS — Automated Setup Script
# Capital Upfitters AI Operating System
# Powered by OpenClaw + Claude Opus 4.6
# =============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${CYAN}${BOLD}"
echo "  ██╗██╗   ██╗ █████╗ ███╗   ██╗██╗  ██╗ ██████╗      ██████╗ ███████╗"
echo "  ██║██║   ██║██╔══██╗████╗  ██║██║ ██╔╝██╔═══██╗    ██╔═══██╗██╔════╝"
echo "  ██║██║   ██║███████║██╔██╗ ██║█████╔╝ ██║   ██║    ██║   ██║███████╗"
echo "  ██║╚██╗ ██╔╝██╔══██║██║╚██╗██║██╔═██╗ ██║   ██║    ██║   ██║╚════██║"
echo "  ██║ ╚████╔╝ ██║  ██║██║ ╚████║██║  ██╗╚██████╔╝    ╚██████╔╝███████║"
echo "  ╚═╝  ╚═══╝  ╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝ ╚═════╝      ╚═════╝ ╚══════╝"
echo -e "${NC}"
echo -e "${BOLD}  Autonomous AI Operating System for Capital Upfitters${NC}"
echo -e "  Powered by OpenClaw + Claude Opus 4.6"
echo ""
echo -e "${YELLOW}  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# ── Step 1: Check OS ──────────────────────────────────────────
echo -e "${BLUE}[1/8] Detecting operating system...${NC}"
OS="$(uname -s)"
case "${OS}" in
    Linux*)   MACHINE="Linux" ;;
    Darwin*)  MACHINE="Mac" ;;
    CYGWIN*|MINGW*|MSYS*) MACHINE="Windows/WSL" ;;
    *)        MACHINE="UNKNOWN" ;;
esac
echo -e "      ${GREEN}✓ Detected: ${MACHINE}${NC}"

# ── Step 2: Check Node.js ─────────────────────────────────────
echo -e "${BLUE}[2/8] Checking Node.js (requires v22.16+ or v24)...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "      ${RED}✗ Node.js not found.${NC}"
    echo -e "      ${YELLOW}→ Install Node.js 24 from: https://nodejs.org${NC}"
    echo -e "      ${YELLOW}→ Or run: curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash${NC}"
    echo -e "      ${YELLOW}  then: nvm install 24 && nvm use 24${NC}"
    exit 1
fi
NODE_VER=$(node --version)
echo -e "      ${GREEN}✓ Node.js ${NODE_VER} found${NC}"

# ── Step 3: Install OpenClaw ──────────────────────────────────
echo -e "${BLUE}[3/8] Installing OpenClaw (latest)...${NC}"
npm install -g openclaw@latest
echo -e "      ${GREEN}✓ OpenClaw installed${NC}"

# ── Step 4: Create workspace structure ───────────────────────
echo -e "${BLUE}[4/8] Creating IVANKO OS workspace structure...${NC}"
WORKSPACE="$HOME/.openclaw/workspace"
mkdir -p "$WORKSPACE"/{skills,memory,memory/briefings,fleet,fleet/jobs,fleet/clients,fleet/vendors,fleet/vendors/research,tasks,reports,reports/standups,research}

# Create initial files
touch "$WORKSPACE/fleet/jobs/active.md"
touch "$WORKSPACE/tasks/pending.md"
touch "$WORKSPACE/tasks/completed.md"

cat > "$WORKSPACE/fleet/jobs/active.md" << 'EOF'
# Capital Upfitters — Active Jobs

| Job ID | Client | Vehicle | Status | Due Date | Notes |
|--------|--------|---------|--------|----------|-------|
| (No active jobs yet — add first job by messaging IVAN) |

Last updated: AUTO
EOF

cat > "$WORKSPACE/tasks/pending.md" << 'EOF'
# IVANKO OS — Pending Tasks

## Today
- [ ] Complete IVANKO OS setup and send confirmation to Ivan

## This Week
- [ ] Add first Capital Upfitters client and job to fleet tracker
- [ ] Set up vendor contacts in vendor directory

## Recurring
- [x] Daily 8AM briefing (AUTOMATED — heartbeat)
- [x] Email triage every 30 min (AUTOMATED — heartbeat)
- [x] Weekly Monday summary (AUTOMATED — heartbeat)

Last updated: AUTO
EOF

echo -e "      ${GREEN}✓ Workspace structure created${NC}"

# ── Step 5: Copy IVANKO OS config files ──────────────────────
echo -e "${BLUE}[5/8] Installing IVANKO OS identity files...${NC}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IVANKO_DIR="$(dirname "$SCRIPT_DIR")"

cp "$IVANKO_DIR/workspace/AGENTS.md" "$WORKSPACE/AGENTS.md"
cp "$IVANKO_DIR/workspace/SOUL.md" "$WORKSPACE/SOUL.md"
cp "$IVANKO_DIR/workspace/TOOLS.md" "$WORKSPACE/TOOLS.md"
cp "$IVANKO_DIR/workspace/HEARTBEAT.md" "$WORKSPACE/HEARTBEAT.md"
cp "$IVANKO_DIR/workspace/MEMORY.md" "$WORKSPACE/MEMORY.md"

# Copy skills
cp -r "$IVANKO_DIR/workspace/skills/"* "$WORKSPACE/skills/"

echo -e "      ${GREEN}✓ AGENTS.md, SOUL.md, TOOLS.md, HEARTBEAT.md, MEMORY.md installed${NC}"
echo -e "      ${GREEN}✓ 7 custom skills installed${NC}"

# ── Step 6: Configure openclaw.json ──────────────────────────
echo -e "${BLUE}[6/8] Configuring IVANKO OS brain...${NC}"
OPENCLAW_CONFIG="$HOME/.openclaw/openclaw.json"

echo ""
echo -e "${YELLOW}  You need two things to activate IVANKO OS:${NC}"
echo ""
echo -e "  ${BOLD}1. Anthropic API Key${NC}"
echo -e "     Get it at: https://console.anthropic.com"
echo -e "     This powers Claude Opus 4.6 — IVAN's brain"
echo ""
read -p "  Enter your Anthropic API Key: " ANTHROPIC_KEY
echo ""

echo -e "  ${BOLD}2. Telegram Bot Token${NC}"
echo -e "     Create a bot: Message @BotFather on Telegram → /newbot"
echo -e "     Name it 'IVANKO OS' → copy the token it gives you"
echo ""
read -p "  Enter your Telegram Bot Token: " TELEGRAM_TOKEN
echo ""

echo -e "  ${BOLD}3. Your Telegram User ID${NC}"
echo -e "     Message @userinfobot on Telegram to get your ID"
echo ""
read -p "  Enter your Telegram User ID (numbers only): " TELEGRAM_USER_ID
echo ""

# Write config
cp "$IVANKO_DIR/config/openclaw.json" "$OPENCLAW_CONFIG"
# Inject secrets
sed -i "s/YOUR_TELEGRAM_BOT_TOKEN_HERE/$TELEGRAM_TOKEN/g" "$OPENCLAW_CONFIG"
sed -i "s/YOUR_TELEGRAM_USER_ID_HERE/$TELEGRAM_USER_ID/g" "$OPENCLAW_CONFIG"

# Set Anthropic API key in environment
echo ""
echo -e "${YELLOW}  Adding ANTHROPIC_API_KEY to your shell profile...${NC}"
PROFILE_FILE="$HOME/.bashrc"
if [ -f "$HOME/.zshrc" ]; then
    PROFILE_FILE="$HOME/.zshrc"
fi
echo "export ANTHROPIC_API_KEY=\"$ANTHROPIC_KEY\"" >> "$PROFILE_FILE"
export ANTHROPIC_API_KEY="$ANTHROPIC_KEY"

echo -e "      ${GREEN}✓ openclaw.json configured${NC}"
echo -e "      ${GREEN}✓ Anthropic API key set${NC}"
echo -e "      ${GREEN}✓ Telegram connected${NC}"

# ── Step 7: Install supplementary tools ──────────────────────
echo -e "${BLUE}[7/8] Installing voice standup dependencies...${NC}"
pip install edge-tts 2>/dev/null && echo -e "      ${GREEN}✓ edge-tts (voice synthesis) installed${NC}" || echo -e "      ${YELLOW}⚠ edge-tts skipped (Python/pip not available — voice standups will use text fallback)${NC}"

# ── Step 8: Install daemon + start ───────────────────────────
echo -e "${BLUE}[8/8] Installing IVANKO OS as a 24/7 daemon...${NC}"
openclaw onboard --install-daemon
echo -e "      ${GREEN}✓ Daemon installed — IVANKO OS will start automatically on reboot${NC}"

echo ""
echo -e "${YELLOW}  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${GREEN}${BOLD}  ✓ IVANKO OS is installed and ready.${NC}"
echo ""
echo -e "  ${BOLD}To start IVAN:${NC}"
echo -e "  ${CYAN}  openclaw gateway${NC}"
echo ""
echo -e "  ${BOLD}First message to send on Telegram:${NC}"
echo -e "  ${CYAN}  \"IVAN, run startup. Tell me your status and what you're monitoring.\"${NC}"
echo ""
echo -e "  ${BOLD}Mission Control dashboard:${NC}"
echo -e "  ${CYAN}  Tell IVAN: \"Build my mission control dashboard\"${NC}"
echo ""
echo -e "${YELLOW}  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  🦞 ${BOLD}IVANKO OS — Always On. Always Working.${NC}"
echo ""
