---
name: approval-center
description: The global human approval hub for IVANKO OS. All consequential agent outputs — quotes, messages, tasks, decisions — queue here before any action is taken. Ivan approves, edits, or rejects via Telegram. Use when Ivan says "show approvals", "what's pending", or "approval queue".
---

# Approval Center — IVANKO OS Core Control Hub

## Purpose
The Approval Center is not a UI feature. It is an architectural layer.
Nothing consequential exits IVANKO OS without passing through this hub.

## Queue File
All pending approvals are tracked in `approval-queue/pending.md`
All processed approvals are archived in `approval-queue/history/YYYY-MM-DD.md`

## Item Types in Queue

| Type | Examples | Risk Level |
|------|---------|-----------|
| `QUOTE_DRAFT` | Estimator output | HIGH — money |
| `OUTBOUND_EMAIL` | Follow-up, quote send, reply | MEDIUM — reputation |
| `OUTBOUND_MESSAGE` | WhatsApp, SMS | MEDIUM |
| `TASK_ASSIGNMENT` | Delegate to someone | LOW |
| `AGENT_DECISION` | Rebate match, scheduling choice | LOW-MEDIUM |
| `DATA_CHANGE` | Update client record, close a job | LOW |

## Queue Entry Format
Each item in `approval-queue/pending.md`:

```markdown
## [APPROVAL-ID]: [Type] — [One-Line Summary]
**Business:** [Capital Upfitters | Upfit Portal | Global]
**Entity:** [Lead ID / Quote ID / Client Name]
**Risk Level:** [HIGH / MEDIUM / LOW]
**Drafted by:** [Agent Name]
**Queued at:** [YYYY-MM-DD HH:MM]
**Waiting:** [X hours]
**Status:** PENDING

### Draft Content
[Full content of what would be sent/done]

### Agent Reasoning
[Why the agent drafted this]

### Assumptions
[Any assumptions made]

### Ivan's Options
- APPROVE [APPROVAL-ID] — execute as-is
- EDIT [APPROVAL-ID]: [your changes] — modify and execute
- REJECT [APPROVAL-ID]: [reason] — discard and log
```

## Approval Commands (Via Telegram)

Ivan sends one of these to the bot:

```
APPROVE A-0042
→ Executes item, moves to history, marks complete

EDIT A-0042: Change the labor rate to $85/hr and adjust total
→ IVAN applies edit, shows Ivan the updated version, waits for APPROVE

REJECT A-0042: Client changed their mind
→ Discards item, logs reason, notifies relevant agent
```

## Approval Center Dashboard (When Ivan asks "show approvals")

```
📋 APPROVAL CENTER — [Date/Time]

⏳ PENDING ([total count])

🔴 HIGH RISK ([count]):
• [A-0042] QUOTE_DRAFT — [Client] — $[amount] — waiting [X]h

🟡 MEDIUM ([count]):
• [A-0041] OUTBOUND_EMAIL — [Recipient] — Re: [subject] — waiting [X]h

🟢 LOW ([count]):
• [A-0040] TASK_ASSIGNMENT — [task] — [X]h

RECENTLY APPROVED (last 24h): [count]
RECENTLY REJECTED (last 24h): [count]

Reply: APPROVE [ID] | EDIT [ID]: [changes] | REJECT [ID]: [reason]
```

## Escalation Rules

| Condition | Action |
|-----------|--------|
| Item waiting >2h | Add 🟡 reminder to next heartbeat |
| Item waiting >6h | Send 🔴 Telegram alert |
| HIGH RISK item waiting >1h | Send 🔴 Telegram alert immediately |
| Quote with LOW margin | Flag extra warning in queue entry |

## Post-Approval Actions

After Ivan approves:
- **QUOTE_DRAFT** → Move to Approved Quotes, offer to prepare send format
- **OUTBOUND_EMAIL** → Send via inbox-monitor, log in communication thread
- **TASK_ASSIGNMENT** → Create task record, assign, notify
- **AGENT_DECISION** → Execute, log in audit trail

## Audit Trail
Every approval action is logged:
- `audit/approvals-YYYY-MM-DD.md`
- Includes: who approved, what was changed, what was executed, timestamp
- This log is immutable — no deletions, ever
