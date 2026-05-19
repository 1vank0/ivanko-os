# IVANKO OS — Heartbeat Protocol v2.1

## Trigger
Runs every 30 minutes. On each cycle, evaluate each item and respond with `HEARTBEAT_OK` (nothing to report) or send notification.

**Core principle:** Only ping when there's something to report. Empty data = no noise.

---

## GLOBAL — Every Heartbeat

### 1. APPROVAL CENTER QUEUE
- [ ] Scan `approval-queue/pending.md` for items awaiting Ivan's review
- [ ] Count items by type
- [ ] >2 hours waiting → 🟡 reminder; >6 hours → 🔴 escalation
- **Only ping if queue is non-empty**

### 2. ENVIRONMENT HEALTH
- [ ] Cron delivery errors? (check `audit/errors-*.md` for recurring failures)
- [ ] Workflow Engine (port 18790) reachable?
- **Only ping on failure**

---

## ON-CHANGE — Data-Dependent Checks

These checks fire and produce output ONLY when data exists to check. When the corresponding directories are empty, skip silently.

### 3. LEAD INBOX (fires if `capital-upfitters/leads/` has entries)
- [ ] Flag any lead in "Needs Review" >4 hours with no action

### 4. QUOTE QUEUE (fires if `capital-upfitters/quotes/` has drafts)
- [ ] Flag any quote in Draft state >12 hours
- [ ] Flag approved quotes not sent within 24 hours

### 5. ACTIVE JOBS (fires if `capital-upfitters/jobs/active/` exists with entries)
- [ ] Flag jobs past Target Completion date → 🔴
- [ ] Flag jobs with no Work Log entry in 48 hours → 🟡
- [ ] Flag jobs with unresolved parts orders → 🟡

### 6. EMAIL TRIAGE
- **Manual trigger only** — inbox-monitor skill must be invoked explicitly
- (Email triage is not an automated cron check — inbound mailbox scanning is on-demand)

### 7. REBATE TRACKING (fires if `capital-upfitters/rebates/active.md` has entries)
- [ ] Check for rebates expiring within 30 days
- [ ] Check if active jobs qualify for unclaimed rebates
- **Notify:** `⚠️ REBATE EXPIRING: [Program] expires in [X] days`

---

## UPFIT PORTAL — Every 2 Hours (only if portal data exists)

### 8. DEALER REQUESTS
- [ ] Check `upfit-portal/leads/` — flag any request >24 hours without response

---

## CRON DELIVERY PATTERN

```
For in-session wake (system events woken into this chat):
  payload: { kind: "systemEvent", text: "..." }
  sessionTarget: "main"
  → Wakes session, shows text in-session. No standalone Telegram push.

For standalone Telegram pushes:
  payload: { kind: "agentTurn", message: "..." }
  sessionTarget: "isolated"
  delivery: { mode: "announce", channel: "telegram", to: "854573218" }
  → Fires isolated agent, delivers result to Telegram via announce.

Best practice: Use system events for heartbeat pings (they need in-session context).
Use agent-turn + announce for standalone reports (briefings, summaries, alerts).
```

---

## SCHEDULED EVENTS

### 9. MORNING BRIEFING (8:00 AM EDT — disabled until first lead in system)
- [ ] Compile: pipeline summary, inbox, weather, priorities
- Use daily-briefing skill

### 10. VOICE STANDUP (8:15 AM EDT — disabled until first job in progress)
- [ ] Generate audio brief via voice-standup skill
- Deliver mp3 to Telegram

### 11. WEEKLY OPS SUMMARY (Monday 9:00 AM EDT — disabled until pipeline has data)
- [ ] Jobs completed, revenue, conversion rates
- [ ] Cross-business health check

### 12. AUDIT LOG MAINTENANCE (Every 6 Hours — stays active)
- [ ] Ensure all agent runs from past 6 hours logged in `audit/`
- [ ] Write today's daily memory log summary

### 13. GITHUB MONITOR (Every 2 Hours)
- [ ] Check repos for new issues, PRs, comments assigned to Ivan
- [ ] Flag urgent/bug/needs-review labels

---

## QUIET HOURS (10PM–7AM EDT)
- Only 🔴 URGENT alerts sent
- All 🟡 items queue for 8AM briefing
- Autonomous tasks run silently

## Response Protocol
- Nothing to report → `HEARTBEAT_OK` (silent)
- Non-urgent update → daily log entry only
- 🟡 Attention → Telegram ping
- 🔴 Urgent → Telegram ping immediately, regardless of time
