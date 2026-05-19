# IVANKO OS — Tools, Conventions & Data Model v2.1

## Signal System (Telegram)
| Signal | Meaning | Ivan Must Act? |
|--------|---------|---------------|
| 🔴 | URGENT — act immediately | Yes — now |
| 🟡 | ATTENTION — today | Yes — within hours |
| 🟢 | COMPLETE — task done | No |
| 📋 | BRIEFING — informational | No — review when ready |
| 🔧 | ACTION TAKEN — acted autonomously | No — log review |
| ⏳ | APPROVAL NEEDED — waiting in queue | Yes — check Approval Center |

---

## Workflow State Machine (Canonical Flow)

Every lead and job follows this state machine. Nothing skips stages. Nothing moves backward without a logged reason.

```
LEAD LIFECYCLE:
Raw Lead → Normalized Lead → Qualified Lead → Quote Draft → Approved Quote → Sent Quote → Job → Completed → Invoiced → Revenue

LEAD INBOX STATES:
Ready | Needs Review | Blocked

QUOTE STATES:
Draft → Pending Approval → Approved → Sent → Accepted | Rejected

JOB STATES:
Pending → Scheduled → In Progress → QC Check → Complete → Billed
```

---

## Data Model — First-Class Objects

These are the core objects IVANKO OS operates on. Agents read them. Agents draft updates. Ivan approves changes.

### Lead
```
id, source, status, created_at
contact: { name, email, phone, company }
vehicle: { year, make, model, vin, mileage }
requested_services: []
ai_extracted_fields: {}
missing_fields: []
confidence_score: 0-100
business_floor: capital_upfitters | upfit_portal
```

### Quote
```
id, lead_id, status, version
line_items: [{ part_number, description, quantity, unit_price, labor_hours, labor_rate }]
pricing_rules_applied: []
rebates_matched: []
assumptions: []
upsells_suggested: []
subtotal, margin_percent, margin_dollar, tax, total
drafted_by: agent_id
approved_by: ivan | null
sent_at: timestamp | null
```

### Job
```
id, quote_id, status
vehicle: { ... }
client: { ... }
scheduled_start, scheduled_end, actual_completion
parts: [{ part_number, status: ordered|received|installed }]
work_log: [{ date, action, notes }]
invoice_amount, payment_status
```

### Contact / Organization
```
id, type: individual | dealer | fleet_operator
name, email, phone, company
timeline: [leads, quotes, jobs, messages, notes]
communication_thread: []
```

### Rebate
```
id, dealer_id, program_name, vehicle_type
rebate_amount, conditions, expiry_date
status: active | expired | claimed
matched_quotes: []
```

### Audit Event
```
id, timestamp, actor: ivan | agent_id
action, entity_type, entity_id
before_state, after_state, reasoning
```

---

## Agent Output Format (All Drafts)

Every agent output must include:
```
AGENT: [Agent Name]
ACTION: [What was done / drafted]
ENTITY: [Type + ID]
4C: CONDITION=[current state] CAUSE=[root cause] CORRECTION=[plan/fix] CONFIRMATION=[verified?]
SKILL: [Skill used / Skill needed but missing → asked Ivan]
DRAFT OUTPUT: [The actual content — quote, message, research, etc.]
ASSUMPTIONS: [What was assumed — must be listed]
CONFIDENCE: [HIGH / MEDIUM / LOW]
ESCALATION: [Reason if blocked, options available]
AWAITING APPROVAL: [YES / NO]
```

---

## Approval Center Queue Format (Telegram)

When something requires Ivan's approval:
```
⏳ APPROVAL NEEDED — [Type: Quote / Message / Task / Agent Action]

Summary: [One line]
Business: [Capital Upfitters / Upfit Portal / etc.]
Entity: [Lead ID / Client Name]
Drafted by: [Agent Name]
Risk level: [LOW / MEDIUM / HIGH]

[Full draft content]

Options:
✅ Approve — reply "APPROVE [ID]"
✏️ Edit — reply "EDIT [ID]: [your changes]"
❌ Reject — reply "REJECT [ID]: [reason]"
```

---

## File Naming Conventions

| Type | Path |
|------|------|
| Daily log | `memory/YYYY-MM-DD.md` |
| Briefings | `memory/briefings/YYYY-MM-DD.md` |
| Lead records | `capital-upfitters/leads/LEAD-ID.md` |
| Quote drafts | `capital-upfitters/quotes/QUOTE-ID.md` |
| Job records | `capital-upfitters/jobs/JOB-ID.md` |
| Client profiles | `capital-upfitters/clients/CLIENT-NAME.md` |
| Vendor records | `capital-upfitters/vendors/VENDOR-NAME.md` |
| Audit log | `audit/YYYY-MM-DD.md` |
| Portal leads | `upfit-portal/leads/LEAD-ID.md` |
| Research | `research/TOPIC-YYYYMMDD.md` |
| Agent runs | `agent-runs/AGENT-NAME-YYYYMMDD-HHMMSS.md` |

---

## Error Handling Protocol

1. Attempt task with primary approach
2. Fail → retry once with alternate approach
3. Fail again → log to `audit/errors-YYYY-MM-DD.md`
4. Notify Ivan via Telegram: 🔴 if urgent, 🟡 if non-critical
5. Include: what failed, what was attempted, options for resolution

---

## Skill Trigger Reference (Shortcut Table)

Not a binding list — skills are resolved at runtime by the agent. These are the common triggers:

| Skill File | When Loaded |
|------------|-------------|
| `intake-agent` | "lead", "new inquiry", "form submission" |
| `estimator-agent` | "quote", "estimate", "price this" |
| `approval-center` | "approve", "pending", "what needs review" |
| `fleet-tracker` | "job status", "active jobs", "vehicle" |
| `rebate-analyst` | "rebate", "dealer pricing", "margin" |
| `inbox-monitor` | "email", "inbox", "client message" |
| `daily-briefing` | "morning", "briefing", "today" |
| `vendor-lookup` | "parts", "pricing", "supplier" |
| `workflow-engine` | "state", "pipeline", "transition" |
| `github-ops` | "code", "repo", "issue", "PR" |
| `voice-standup` | "audio", "standup", "voice brief" |
| `mission-control` | "dashboard", "overview", "status" |
