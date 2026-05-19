# Command Center Redesign

## Purpose
Rebuild the IVANKO OS Command Center (/) from an empty placeholder into a real-time ops dashboard that shows Ivan the state of the entire system at a glance. No empty data sections. Every card displays live data.

## Aesthetic Direction
**Terminal-industrial.** Dark foundation with electric green/teal accents. Inspired by NASA mission control and Bloomberg terminals. Monospace data, precision spacing, density where it matters. The system's pulse visualized.

## Layout
```
┌─────────────────────────────────────────────────────────────┐
│  ⬡ IVANKO OS          ONLINE   2/19 agents   8:04 PM EDT   │
├──────────┬──────────────────────────────────────────────────┤
│          │  ┌─────────────┬─────────────┬──────────────┐   │
│ Command  │  │ ENGINE      │ SKILL FORGE │ QUEUES       │   │
│ Center   │  │ Uptime: 4d  │ 125 total   │ Approvals:35 │   │
│          │  │ Runs: 32    │ Prod: 1     │ Leads: 0     │   │
│ Agents   │  │ Failed: 0   │ Sandbox: 5  │ Quotes: 0    │   │
│          │  └─────────────┴─────────────┴──────────────┘   │
│ Skill    │                                                 │
│ Forge    │  ┌──────────────────────────────────────────┐   │
│          │  │ ACTIVITY FEED                             │   │
│ Pipeline │  │ [13:00] Skill Forge — 53 new skills      │   │
│          │  │ [12:30] Backup configured                 │   │
│ Approvals│  │ [11:00] Webapp test — all ✅             │   │
│          │  └──────────────────────────────────────────┘   │
│ Cap Upf  │                                                 │
│          │  ┌──────────────┬──────────────┬──────────────┐ │
│ Settings │  │ FLOORS       │ AGENTS       │ CRON         │ │
│          │  │ F1: Cap Upf  │ Rick 🟢      │ 5 active     │ │
│          │  │ F2: Portal   │ Jeff 🟢      │ 2 disabled   │ │
│          │  │ F4: Ventures │ Gary ⚫      │ 0 failed     │ │
│          │  └──────────────┴──────────────┴──────────────┘ │
└──────────┴──────────────────────────────────────────────────┘
```

## Components to Build

### 1. System Status Bar (top header)
- Status indicator (green dot + "ONLINE")
- Model name
- Agent count (online/total)
- Live clock
- Integration badges (Telegram, GitHub, Engine)

### 2. Stats Grid (3 cards)
**Engine Card:** uptime, total runs, failed runs, active runs
**Skill Forge Card:** total skills, production, sandbox, observed
**Queues Card:** approval count (highlight if >0), leads, quotes, follow-ups

### 3. Activity Feed
- Fetch audit log from `/pipeline/actions`
- Render as timeline with icons per action type
- Auto-scroll, newest first
- Empty state: show system milestones instead

### 4. Floors + Agents + Cron (3-column bottom row)
**Floors:** Active businesses with status indicators
**Agents:** Online/offline grid with current task
**Cron:** Active/disabled/failed job counts

## Data Sources
- `/pipeline/health` — runs, agents, approvals
- `/pipeline/skills` — forge stats
- `/pipeline/actions` — activity feed
- `/queues` — queue counts
- `/system` — engine info, uptime

## Files to Modify
- `src/pages/Dashboard.tsx` — full rewrite
- `src/pages/SettingsPage.tsx` — remove Skill Forge list (moved to /skills)
- Potentially: add a CSS module for shared tokens

## Non-Goals
- Not rewriting the entire app
- Not adding mobile responsiveness (yet)
- Not touching other pages
