# IVANKO OS — Master Operations Guide
**Version 1.0 | Capital Upfitters | Powered by OpenClaw + Claude Opus 4.6**

---

## What Is IVANKO OS?

IVANKO OS is a 24/7 autonomous AI operating system built on OpenClaw — a local-first, open-source AI agent framework. Unlike a chatbot, IVANKO OS:

- **Runs on your machine** while you sleep, drive, or work jobs
- **Acts without being asked** — checks email, monitors jobs, sends briefings on schedule
- **Remembers everything** — clients, vendors, jobs, preferences persist forever
- **Talks to you on Telegram** — like a COO reporting to a CEO
- **Has a brain: IVAN** — powered by Claude Opus 4.6, the most capable agentic AI model available

---

## Architecture

```
YOUR MACHINE
├── OpenClaw Gateway (daemon — runs 24/7, survives reboots)
│   ├── IVAN Brain (Claude Opus 4.6 via Anthropic API)
│   ├── Heartbeat (every 30 min — autonomous check/act loop)
│   └── Telegram Channel (bidirectional comms)
│
└── ~/.openclaw/workspace/  ← IVANKO OS BRAIN FILES
    ├── AGENTS.md           ← Org structure, delegation rules
    ├── SOUL.md             ← IVAN's identity, personality, business context
    ├── TOOLS.md            ← Tool conventions and reporting format
    ├── HEARTBEAT.md        ← 24/7 autonomous task checklist
    ├── MEMORY.md           ← Long-term business memory (append forever)
    ├── memory/
    │   ├── YYYY-MM-DD.md   ← Daily logs (auto-written)
    │   └── briefings/      ← All past briefings archived
    ├── fleet/
    │   ├── jobs/active.md  ← All open Capital Upfitters jobs
    │   ├── clients/        ← Client profiles
    │   └── vendors/        ← Vendor contacts + research
    ├── tasks/
    │   ├── pending.md      ← Task queue
    │   └── completed.md    ← Task archive
    ├── reports/            ← All generated reports
    └── skills/             ← Custom IVANKO OS skills
        ├── fleet-tracker/
        ├── inbox-monitor/
        ├── daily-briefing/
        ├── vendor-lookup/
        ├── github-ops/
        ├── voice-standup/
        └── mission-control/
```

---

## Installation (First Time)

### Prerequisites
| Requirement | Version | Get It |
|-------------|---------|--------|
| Node.js | v24 (recommended) or v22.16+ | https://nodejs.org |
| npm | Included with Node | — |
| Python 3 + pip | For voice standups | https://python.org (optional) |
| Telegram account | For comms | App store |
| Anthropic API key | For Claude brain | https://console.anthropic.com |

### Step-by-Step Install

**1. Run the setup script:**
```bash
bash setup.sh
```
The script will guide you through everything interactively.

**OR install manually:**

```bash
# Install OpenClaw
npm install -g openclaw@latest

# Install the daemon (runs IVAN on startup automatically)
openclaw onboard --install-daemon

# Copy IVANKO OS files to workspace
cp workspace/AGENTS.md ~/.openclaw/workspace/
cp workspace/SOUL.md ~/.openclaw/workspace/
cp workspace/TOOLS.md ~/.openclaw/workspace/
cp workspace/HEARTBEAT.md ~/.openclaw/workspace/
cp workspace/MEMORY.md ~/.openclaw/workspace/
cp -r workspace/skills/* ~/.openclaw/workspace/skills/

# Copy and edit config
cp config/openclaw.json ~/.openclaw/openclaw.json
# Edit ~/.openclaw/openclaw.json to add your Telegram token and user ID

# Set your API key
export ANTHROPIC_API_KEY="your-key-here"
# Add to ~/.bashrc or ~/.zshrc to make it permanent

# Install voice synthesis (optional)
pip install edge-tts

# Start the gateway
openclaw gateway
```

**2. Create your Telegram bot:**
- Open Telegram → search `@BotFather`
- Send `/newbot`
- Name: `IVANKO OS`
- Username: `ivanko_os_bot` (or any available name)
- Copy the token → paste in setup or `openclaw.json`

**3. Get your Telegram User ID:**
- Message `@userinfobot` on Telegram
- Copy the number → paste in setup or `openclaw.json`

**4. Start the gateway:**
```bash
openclaw gateway
```

**5. Send your first message to the Telegram bot:**
```
IVAN, run startup. Tell me your status and what you're monitoring.
```

---

## Daily Operations

### How IVAN Communicates With You

| Signal | Meaning | Action Required |
|--------|---------|----------------|
| 🔴 | URGENT — act immediately | Yes — right now |
| 🟡 | ATTENTION — today | Yes — within hours |
| 🟢 | COMPLETE — task done | No — just FYI |
| 📋 | BRIEFING — informational | No — review when convenient |
| 🔧 | ACTION TAKEN — IVAN acted autonomously | No — log review |

### What Happens Automatically (Every 30 Minutes)
1. Email inbox checked → urgent items flagged
2. Active fleet jobs checked → overdue items flagged
3. Task queue reviewed → autonomous tasks executed
4. GitHub repos checked for new issues/PRs
5. Memory written if anything significant happened

### What Happens on Schedule

| Time | Event |
|------|-------|
| 8:00 AM EDT (weekdays) | 📋 Morning Briefing sent to Telegram |
| 8:15 AM EDT (weekdays) | 🎤 Voice Standup audio sent to Telegram |
| Every 30 min | Heartbeat check (silent unless action needed) |
| Monday 9:00 AM EDT | 📊 Weekly Ops Summary |
| Monday 9:15 AM EDT | 🎤 Weekly Strategy Voice Standup |

---

## Commands You Can Send IVAN

### Fleet & Jobs
```
New job: [Client name] — [vehicle] — [upfit description] — due [date]
Update job [ID]: [what changed]
Job report
What jobs are overdue?
Parts status
```

### Email & Communications
```
Check inbox
Any urgent emails?
Draft response to [client name] about [topic]
Send briefing to [client]
```

### Research & Vendors
```
Find pricing for [part name] for Cessna 172
Compare shelving systems for [vehicle type]
Look up [vendor name] — do we have a history?
Research [topic]
```

### Briefings
```
Morning briefing
Give me a standup [audio]
End of day summary
Weekly report
```

### System
```
IVAN, status
What are you monitoring?
Show me the task queue
Build my mission control dashboard
Memory search: [topic]
```

### GitHub
```
Check GitHub
Any new issues?
Create issue: [repo] — [title] — [description]
```

---

## Customization

### Adding a New Skill
1. Create folder: `~/.openclaw/workspace/skills/MY-SKILL/`
2. Create `SKILL.md` with frontmatter:
```markdown
---
name: my-skill
description: What this skill does — when IVAN should use it
---

# Skill Name
[Instructions for IVAN on how to use this skill]
```
3. No restart needed — OpenClaw hot-reloads skills

### Updating IVAN's Memory
Tell IVAN directly:
```
Remember: [fact to store permanently]
```
Or edit `~/.openclaw/workspace/MEMORY.md` directly.

### Adding a Cron Job (Scheduled Task)
Tell IVAN:
```
Every day at 3PM, check [X] and send me a report
```
IVAN creates the cron job automatically and shows you the schedule.

### Adding a New Fleet Job
```
New job: [Client Name] — [Year Make Model] — [upfit description] — target completion [date]
```
IVAN creates the job record, assigns an ID, and starts tracking it.

---

## Troubleshooting

### IVAN isn't responding on Telegram
1. Check if gateway is running: `ps aux | grep openclaw`
2. Restart: `openclaw gateway`
3. Check Telegram bot token in `~/.openclaw/openclaw.json`

### Gateway crashes on startup
Open Claude Code or any code editor, navigate to `~/.openclaw/`, and ask:
```
My OpenClaw doesn't work. Please go in and see why.
```
This fixes 99% of config issues.

### Heartbeat not running
```bash
# Check daemon status (Linux)
systemctl status openclaw

# Restart daemon (Linux)
systemctl restart openclaw

# Check daemon (macOS)
launchctl list | grep openclaw
```

### Voice standups not working
```bash
pip install --upgrade edge-tts
edge-tts --voice en-US-GuyNeural --text "IVANKO OS test" --write-media /tmp/test.mp3
```

---

## Security Notes

- IVANKO OS runs **only on your local machine** — no cloud server, no data sent externally except to the Anthropic API (for the Claude brain) and Telegram
- Your workspace files are plain text Markdown — readable, auditable, version-controllable with Git
- IVAN will ask for approval before: sending emails on your behalf, making purchases, deleting files
- Back up your workspace: `cp -r ~/.openclaw/workspace ~/ivanko-os-backup/`
- Optional: `cd ~/.openclaw && git init && git add . && git commit -m "IVANKO OS backup"` for full version history

---

## Recommended Additional Skills (Install from ClawHub)

```bash
# Mission Control dashboard
openclaw skills install mission-control

# ByteRover — persistent memory indexing (16K+ downloads)
openclaw skills install byterover

# WhatsApp CLI — extend to WhatsApp
openclaw skills install wacli

# Google Workspace — Gmail, Calendar, Drive
openclaw skills install gog

# Playwright — browser automation
openclaw skills install playwright-cli

# X Research — Twitter intelligence
openclaw skills install x-research-skill
```

---

## Cost Estimate

| Usage Level | Monthly Cost |
|-------------|-------------|
| Light (occasional use + heartbeat) | ~$15–30/month |
| Active (daily briefings, regular tasks) | ~$50–80/month |
| Heavy (constant automation, many sub-tasks) | ~$100–150/month |

*Costs are Anthropic API charges for Claude Opus 4.6. Reduce by using Claude Sonnet as fallback for routine heartbeat tasks.*

---

*IVANKO OS v1.0 — Built for Capital Upfitters | Maryland, USA*  
*Always on. Always working. Never sleeping.*  
*🦞 Powered by OpenClaw (MIT License) — openclaw.ai*
