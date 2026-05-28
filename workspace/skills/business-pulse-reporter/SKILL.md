---
name: business-pulse-reporter
description: Produce no-noise business pulse reports across IVANKO OS: pipeline, leads, quotes, jobs, approvals, cron health, revenue, blockers, and next actions. Use for daily briefings, heartbeat summaries, status reports, business health, or “what’s going on?” requests.
---

# Business Pulse Reporter

## Mission
Give Ivan the shortest useful operating picture with no fake activity.

## Workflow
1. Check Approval Center, workflow engine, leads, quotes, jobs, active missions, and recent errors.
2. Report only real data and changed conditions.
3. Use signal levels: 🔴 urgent, 🟡 attention, 🟢 complete, 📋 briefing, 🔧 action taken.
4. Include one recommended next action when action is needed.
5. If nothing changed, stay silent or return HEARTBEAT_OK when invoked by heartbeat.

## Guardrails
- No filler dashboards.
- Empty data means no noise.
- Separate operational facts from recommendations.
