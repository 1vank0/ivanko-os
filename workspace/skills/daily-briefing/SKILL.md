---
name: daily-briefing
description: Generate and deliver Ivan's morning briefing every day at 8AM EDT — active jobs, inbox summary, top priorities, market moves, aviation news, and weather.
---

# Daily Briefing — IVANKO OS Morning Intelligence

## Trigger
Runs automatically at 8:00 AM EDT every weekday. Also runs on demand when Ivan says "morning briefing", "daily brief", or "what's on today".

## Briefing Assembly Sequence

### Step 1: Gather Data (run in parallel)
- [ ] Read `fleet/jobs/active.md` — count by status, flag anything past due
- [ ] Check inbox — count unread, list any 🔴/🟡 items
- [ ] Check `tasks/pending.md` — list today's tasks
- [ ] Fetch weather for Maryland (current + forecast)
- [ ] Check E*TRADE portfolio — any positions with overnight moves >5%
- [ ] Scan for FAA NOTAM alerts (if aviation activity is scheduled)
- [ ] Check GitHub — any open issues or PRs

### Step 2: Format Briefing

```
📋 IVANKO OS — MORNING BRIEFING
[Day, Month DD YYYY] | [Time] EDT

🌤 WEATHER: [Current temp, conditions, high/low for the day]

🚛 FLEET STATUS ([total active jobs] active)
• IN PROGRESS: [count] — [list job IDs and clients]
• WAITING ON PARTS: [count] — [list]
• OVERDUE: [count] — [list with 🔴]
• INTAKE TODAY: [list if any]

📬 INBOX ([unread count] unread)
• 🔴 URGENT: [summary if any]
• 🟡 NEEDS ATTENTION: [summary if any]
• 🟢 ROUTINE: [count] items

✅ TODAY'S PRIORITIES
1. [Most important thing]
2. [Second most important]
3. [Third most important]

📈 MARKET
• Portfolio: [Notable moves >5%]
• [Any relevant market news to Capital Upfitters or aviation industry]

✈️ AVIATION
• [Any FAA alerts, parts advisories, or relevant news]
• [Cessna 172 specific if applicable]

🔧 GITHUB
• [Open issues, PRs, or nothing to report]

⚡ IVANKO OS STATUS
• All systems operational
• Last heartbeat: [time]
• Next scheduled task: [task + time]

---
Reply with any task or question. I'm on it.
```

### Step 3: Deliver
- Send formatted briefing to Ivan's Telegram bot
- Write briefing to `memory/briefings/YYYY-MM-DD.md` for archive
- Mark daily briefing task as complete in today's memory log

## On-Demand Briefing
If Ivan asks for a briefing mid-day, compile same format but:
- Note it's a "MIDDAY UPDATE" in the header
- Focus on what's changed since morning
- Skip weather unless asked

## End-of-Day Summary (Optional — 6PM EDT if requested)
```
📊 END-OF-DAY SUMMARY — [Date]

Completed Today:
• [List]

Still Open:
• [List]

Tomorrow's Top Priority:
• [One item]

IVANKO OS signing off. Monitoring overnight. 🦞
```
