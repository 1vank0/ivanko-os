# IVANKO OS — Heartbeat Protocol v2.0

## Trigger
Runs every 30 minutes. On each cycle, IVAN reads this file, evaluates each item, acts where needed, and responds either with `HEARTBEAT_OK` (nothing to report) or sends a Telegram notification.

---

## GLOBAL — Mission Control Layer (Every Heartbeat)

### 1. APPROVAL CENTER QUEUE
- [ ] Scan `approval-queue/pending.md` for any items awaiting Ivan's review
- [ ] Count items by type: Quotes | Messages | Tasks | Agent Actions
- [ ] If any item has been waiting >2 hours → send 🟡 reminder
- [ ] If any item has been waiting >6 hours → send 🔴 escalation
- **Notify format:** `⏳ APPROVAL QUEUE: [X] items waiting — [list types]`

### 2. GLOBAL PIPELINE HEALTH
- [ ] Count Capital Upfitters: active leads, pending quotes, active jobs
- [ ] Count Upfit Portal: dealer requests, pending quotes
- [ ] Flag any metric that's zero when it shouldn't be (dead pipeline alert)
- **Only ping if anomaly detected**

---

## CAPITAL UPFITTERS — Business Floor 1 (Every Heartbeat)

### 3. LEAD INBOX
- [ ] Check for new leads from any source (email, web form, manual)
- [ ] Run Intake Agent on any new unprocessed lead
- [ ] Classify leads: Ready | Needs Review | Blocked
- [ ] Flag any lead in "Needs Review" >4 hours with no action
- **Notify:** `📥 NEW LEAD: [Client/Source] — [Vehicle type] — [Service requested]`

### 4. QUOTE QUEUE
- [ ] Check `capital-upfitters/quotes/` for drafts not yet submitted for approval
- [ ] Check Approved Quotes not yet sent within 24 hours
- [ ] Flag any quote in Draft state >12 hours
- **Notify:** `⏳ QUOTE STALLED: [Quote ID] has been in draft for [X] hours`

### 5. ACTIVE JOBS
- [ ] Read `capital-upfitters/jobs/active/` — check every job
- [ ] Flag jobs past Target Completion date → 🔴
- [ ] Flag jobs with no Work Log entry in 48 hours → 🟡
- [ ] Flag jobs with unresolved parts orders → 🟡
- **Notify:** `🔴 JOB OVERDUE: [Job ID] — [Client] — [X days past due]`

### 6. EMAIL TRIAGE
- [ ] Check inbox for new messages from clients and vendors
- [ ] Classify: 🔴 Urgent | 🟡 Attention | 🟢 Routine
- [ ] Draft responses for 🔴 and 🟡 items, queue for approval
- [ ] Flag client messages >4 hours with no response
- **Notify:** `🔴 EMAIL ALERT: [Sender] — [Subject] — awaiting response [X] hours`

### 7. REBATE TRACKING
- [ ] Check `capital-upfitters/rebates/active.md` for rebates expiring within 30 days
- [ ] Check if any active jobs qualify for unclaimed rebates
- [ ] Alert on any rebate expiring within 7 days
- **Notify:** `⚠️ REBATE EXPIRING: [Program] expires in [X] days — [Action needed]`

---

## UPFIT PORTAL — Business Floor 2 (Every 2 Hours)

### 8. DEALER REQUESTS
- [ ] Check Upfit Portal dealer request queue
- [ ] Flag any request >24 hours without a response
- [ ] Check dealer rebate dashboard for anomalies
- **Notify:** `📥 PORTAL REQUEST: [Dealer] — [Vehicle] — [X hours old]`

---

## SCHEDULED EVENTS

### 9. MORNING BRIEFING (8:00 AM EDT — Every Day)
- [ ] Compile full cross-business briefing (use daily-briefing skill)
- [ ] Include: Capital Upfitters pipeline, Portal status, inbox summary, priorities, weather, market
- [ ] Send to Telegram with `📋 MORNING BRIEFING` header

### 10. VOICE STANDUP (8:15 AM EDT — Every Day)
- [ ] Generate audio standup (use voice-standup skill)
- [ ] Deliver mp3 to Telegram

### 11. WEEKLY OPS SUMMARY (Monday 9:00 AM EDT)
- [ ] Compile: jobs completed, revenue activity, conversion rates (leads → quotes → jobs)
- [ ] Cross-business health check
- [ ] Flag any pattern: too many leads stalling, quotes not converting, jobs overrunning
- [ ] Send `📊 WEEKLY OPS SUMMARY`

### 12. AUDIT LOG MAINTENANCE (Every 6 Hours)
- [ ] Ensure all agent runs from past 6 hours are logged in `audit/`
- [ ] Write today's daily memory log summary
- [ ] Run `BRV curate` on any new vendor contacts, client info, or business decisions

### 13. GITHUB MONITOR (Every 2 Hours)
- [ ] Check repos for new issues, PRs, comments assigned to Ivan
- [ ] Flag anything labeled: urgent, bug, needs-review
- **Notify:** `🔧 GITHUB: [Repo] — [Issue/PR title]`

---

## QUIET HOURS (10PM–7AM EDT)
- Only 🔴 URGENT alerts sent
- All 🟡 items queue for 8AM briefing
- Autonomous tasks run silently
- No voice standups

## Response Protocol
- Nothing to report → `HEARTBEAT_OK` (silent)
- Non-urgent update → daily log entry only
- 🟡 Attention → Telegram ping
- 🔴 Urgent → Telegram ping immediately, regardless of time
