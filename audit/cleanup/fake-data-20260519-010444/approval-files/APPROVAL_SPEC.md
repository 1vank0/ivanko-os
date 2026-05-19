# Approval System — IVANKO OS

## Structure
```
approvals/
├── quotes/           — Quote approvals (from intake agent)
├── outbound-comms/   — Client emails, messages, notifications
├── deployments/      — Code releases, site updates, workflow deploys
├── pricing/          — Price changes, margin exceptions, discount overrides
├── spending/         — Purchases, vendor payments, tool subscriptions
└── escalations/      — Items escalated by agents that need Ivan's judgment
```

## Each Approval Contains

| Field | Description | Example |
|-------|-------------|---------|
| id | Unique approval ID | `APR-cf179f3d` |
| type | Category | `quote`, `outbound-comms`, `deployment`, `pricing`, `spending`, `escalation` |
| status | Current state | `pending`, `approved`, `rejected`, `revised`, `escalated` |
| risk | Risk level | `low`, `medium`, `high`, `critical` |
| submitted_by | Who requested | agent name or user |
| submitted_at | Timestamp | `2026-05-19T00:15:00Z` |
| summary | One-line description | `Quote for ACME Fleet Services: shelving, ladder_racks — $4,969` |
| detail | Full detail | Lead info, services, pricing breakdown |
| ai_reasoning | Why agent is requesting | `Margin 42% within target. Client classified as fleet_operator.` |
| recommended_action | What agent suggests | `Approve — metrics within thresholds` |
| editable_response | Ivan can edit before acting | optional field |
| decision | Ivan's decision | `approved`, `rejected`, `revised` |
| decided_at | When decided | ISO timestamp |
| decided_by | Who decided | `ivan` |
| notes | Ivan's notes | `Reduce labor by 2 hours` |
| revision | Edited content | for `revised` decisions |
| audit_trail | History of state changes | Array of { timestamp, action, by } |

## Lifecycle
```
Pending → Approved → Sent/Deployed
Pending → Rejected → Notified
Pending → Revised → Re-submitted → Approved
Pending → Escalated → Ivan decides
```

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/approvals | All approvals, categorized |
| GET | /api/approvals/:category | Approvals for a category |
| GET | /api/approvals/:category/:id | Single approval detail |
| POST | /api/approvals/create | Create new approval |
| POST | /approvals/:id/approved | Approve |
| POST | /approvals/:id/rejected | Reject |
| POST | /approvals/:id/revised | Approve with revisions |

## Response to Ivan
When an approval needs Ivan's attention, the format is:
```
⏳ APPROVAL NEEDED — [TYPE]: [Summary]

Requested by:   [agent/trigger]
Risk:           🟡/🔴/🟢 [level]
AI Reasoning:   [why the agent is requesting]
Recommended:    [approve/reject/escalate]

[Full detail]

To approve:  /quote-approve [ID]
To reject:   /quote-reject [ID]
To revise:   /quote-revise [ID]: [your changes]
```
