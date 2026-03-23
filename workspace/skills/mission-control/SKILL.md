---
name: mission-control
description: IVANKO OS Mission Control dashboard — a real-time web UI showing all active jobs, agent status, cron jobs, memory logs, and task queues. Build or update the dashboard.
---

# Mission Control — IVANKO OS Command Dashboard

## Purpose
A live web dashboard that gives Ivan a visual overview of the entire IVANKO OS operation. Built once, runs continuously, auto-updates from workspace files.

## Tech Stack
- **Frontend:** React + Vite + TypeScript + Tailwind CSS
- **Data source:** OpenClaw workspace files (read via local file API)
- **Hosting:** Local on same machine (port 3000), accessible via browser
- **Auto-refresh:** Every 60 seconds

## Dashboard Sections

### 1. System Status Bar (Top)
```
IVANKO OS ● ONLINE | Last Heartbeat: [time] | Next: [time] | Brain: Claude Opus 4.6 | 🟢 All Systems Go
```

### 2. Fleet Operations Panel
- Live count of jobs by status (color-coded)
- Table: Job ID | Client | Vehicle | Status | Due Date | Days Remaining
- Red highlight for overdue jobs
- Click any job → expand full details

### 3. Inbox Intelligence Panel
- Unread count badge
- List: Sender | Subject | Priority | Age | Status
- 🔴/🟡/🟢 priority indicators
- "View Draft" button for any pending responses

### 4. Task Queue Panel
- Today's tasks (checked off as completed)
- Upcoming scheduled tasks (cron jobs list)
- IVAN's autonomous actions log (what ran automatically)

### 5. Memory & Knowledge Panel
- Today's daily log preview
- Recent memory entries
- Knowledge base size (file count, KB)
- "Search Memory" input box

### 6. Agent Status Panel (Org Chart)
- Visual representation of IVAN's role structure
- Model being used, token count today, estimated cost
- Skills loaded and active

### 7. Overnight Log Viewer
- Yesterday's autonomous activity summary
- Searchable log of all heartbeat actions

## Build Command
When Ivan says "build mission control" or "launch dashboard":
1. Create the React app in `~/.openclaw/workspace/mission-control/`
2. Install dependencies
3. Configure to read from workspace files
4. Start on port 3000
5. Confirm URL to Ivan: "Mission Control live at http://localhost:3000"

## Update Command
When Ivan says "update dashboard" or "add [feature] to mission control":
1. Read current dashboard code
2. Implement the requested feature
3. Hot-reload (no restart needed with Vite)
4. Confirm update

## Color Scheme
- Background: `#0a0a0a` (near black)
- Accent: `#FF4500` (OpenClaw orange / Capital orange)
- Success: `#22c55e` (green)
- Warning: `#f59e0b` (amber)
- Danger: `#ef4444` (red)
- Text: `#f1f5f9` (near white)
- Cards: `#111827` (dark gray)

## Typography
- Font: `JetBrains Mono` for data, `Inter` for prose
- Monospace everywhere possible — this is a command center, not a website
