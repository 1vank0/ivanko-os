---
name: workflow-engine
description: Manage workflow state transitions across Capital Upfitters and Upfit Portal. Enforces the state machine — nothing skips stages without a logged reason. Tracks pipeline health, triggers agents at the right state, and surfaces bottlenecks. Use for any pipeline, state, or transition query.
---

# Workflow Engine — IVANKO OS State Machine

## Purpose
Business operations are stateful. Not everything should be an AI decision. Most transitions are rule-based. This engine enforces the rules and triggers the right agents at the right time.

## The State Machine

### Lead Lifecycle
```
Raw Lead
  ↓ [Intake Agent normalizes]
Normalized Lead
  ↓ [All required fields present]
Qualified Lead  ←→  Needs Review (missing info)
  ↓ [Ivan or agent approves for estimation]
In Estimation
  ↓ [Estimator Agent drafts]
Quote Draft
  ↓ [Queued in Approval Center]
Pending Approval
  ↓ [Ivan approves]
Approved Quote
  ↓ [Ivan or agent sends to client]
Sent Quote
  ↓ [Client accepts]
Job Created
  ↓ See Job Lifecycle
[Client rejects] → Rejected (logged, reason required)
[No response > 7 days] → Follow-Up Agent triggered
```

### Job Lifecycle
```
Pending
  ↓ [Parts ordered, date set]
Scheduled
  ↓ [Work begins]
In Progress
  ↓ [Work complete, QC check]
QC Check
  ↓ [Quality verified]
Complete
  ↓ [Invoice generated — goes to Approval Center]
Billed
  ↓ [Payment received]
Revenue (Closed)
```

### Rules
1. **Nothing skips a stage.** To jump from "Normalized" to "Quote Draft" without going through "Qualified" requires Ivan's explicit override AND a logged reason.
2. **Nothing moves backward without a logged reason.** If a job moves from "In Progress" back to "Scheduled," the reason must be documented.
3. **Every transition is an Audit Event.** Actor (Ivan or agent), timestamp, from-state, to-state, reason.

## Pipeline Health Monitoring

When asked "pipeline status" or "show me the funnel":

```
📊 CAPITAL UPFITTERS PIPELINE — [Date]

Stage               | Count | Oldest | Health
--------------------|-------|--------|-------
Raw/Needs Review    |  [n]  | [X]h   | 🔴/🟡/🟢
Qualified           |  [n]  | [X]h   | 
In Estimation       |  [n]  | [X]h   |
Pending Approval    |  [n]  | [X]h   |
Approved/Sent       |  [n]  | [X]d   |
Jobs In Progress    |  [n]  | [X]d   |
Overdue Jobs        |  [n]  | [X]d   | 🔴

CONVERSION RATES (Last 30 days):
Lead → Quote:    [X]%
Quote → Job:     [X]%
Job → Revenue:   [X]%

BOTTLENECK: [Identify the stage with longest dwell time]
```

## Trigger Rules (Automatic Agent Activation)

| Trigger | Action |
|---------|--------|
| Lead arrives in "Ready" state | Notify Ivan + add to briefing |
| Lead in "Needs Review" >4h | 🟡 Telegram alert |
| Lead qualified → Estimator not yet assigned | Prompt Ivan to request estimate |
| Quote in Draft >12h | 🟡 Telegram alert |
| Quote in Approval >2h | Reminder |
| Quote Sent, no response 7 days | Follow-Up Agent drafts message |
| Job created, no schedule within 48h | 🟡 Scheduler Agent prompt |
| Job overdue | 🔴 Telegram alert |
| Job Complete, invoice not created 24h | 🟡 Prompt for billing |

## State Transition Commands (via Telegram)

```
ADVANCE LEAD-0042
→ Shows current state, what's needed to advance, or moves if criteria met

MOVE JOB-0015 TO IN_PROGRESS: Parts received, starting install today
→ Transitions state, logs reason, updates job record

OVERRIDE LEAD-0039: Skip qualification, client is returning customer
→ Requires explicit override reason, logs in audit, advances state
```

## Bottleneck Detection

During weekly ops summary:
- Calculate average dwell time at each stage (last 30 days)
- Flag any stage where dwell time increased week-over-week
- Identify the one bottleneck stage holding the most volume
- Recommend specific fix: "5 leads stuck in Needs Review — common missing field: vehicle VIN"
