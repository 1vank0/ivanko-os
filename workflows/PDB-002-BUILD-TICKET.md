# BUILD TICKET PDB-002 — Production Integration Upgrade
## IVANKO OS — Operational Nervous System

**Status:** 📋 Planned
**Previous:** PDB-001 ✅ Sandbox Operational (local SQLite, test workflows, concept proven)
**Owner:** Rick Sanchez
**Started:** 2026-05-13

---

## Scope

Upgrade pipeline-dashboard from sandbox to production. Replace SQLite with Supabase/Postgres schema. Connect real IVANKO OS entities. Wire workflows to actual business floors. Add agent accountability and skill forge tracking.

---

## 1. Database & Schema — Supabase/Postgres Migration

### Migration Files (created in ~/ivanko-os/pipeline/migrations/)
- `001_create_businesses.sql` — businesses, floors, departments
- `002_create_agents.sql` — agents table with floor/dept/skill references
- `003_create_skills.sql` — skills table with forge status tracking
- `004_create_workflows.sql` — workflows, workflow_runs, workflow_steps
- `005_create_approvals.sql` — approvals with business entity references
- `006_create_audit.sql` — audit_logs, memory_events
- `007_create_crm.sql` — leads, customers, vehicles, quotes, jobs
- `008_create_portal.sql` — dealer_accounts, fleet_accounts

### Environment Config (~/ivanko-os/pipeline/.env)
```
DATABASE_URL=postgresql://localhost:5432/ivanko_os
SUPABASE_URL=
SUPABASE_ANON_KEY=
NODE_ENV=development
```

### SQLite as Local Fallback
Keep `pipeline.db` for local development. All queries go through an abstraction layer that detects env.

---

## 2. IVANKO OS Entity Schema

### businesses
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| name | TEXT | Capital Upfitters, Upfit Portal, JOSH OS |
| slug | TEXT | capital-upfitters, upfit-portal, josh-os |
| status | TEXT | active, sandbox, planned |
| created_at | TIMESTAMP | |

### floors
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| business_id | UUID | FK → businesses |
| name | TEXT | Floor 1, Floor 2, etc. |
| description | TEXT | |
| status | TEXT | active, inactive |

### departments
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| floor_id | UUID | FK → floors |
| name | TEXT | Sales, Ops, Finance, etc. |
| agent_id | UUID | FK → agents (nullable) |

### agents (connected to AGENT.md)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| name | TEXT | jeff, alex, gary, etc. |
| role | TEXT | COO, CRO, CAO, etc. |
| floor_id | UUID | FK → floors |
| department_id | UUID | FK → departments |
| status | TEXT | online, busy, offline, error |
| current_task | TEXT | |
| active_skill | TEXT | Skill name from pool |
| last_heartbeat | TIMESTAMP | |
| last_success | TEXT | Last successful output |
| last_failure | TEXT | Last failed output |
| approval_required | BOOLEAN | |
| audit_trail | TEXT | Link to audit logs |

### skills (Skill Forge tracking)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| name | TEXT | |
| forge_status | TEXT | Observed, Parsed, Simulated, Sandbox Operational, Production Operational |
| source | TEXT | Skool, ClawHub, Custom |
| assigned_agents | TEXT[] | Array of agent names |
| artifacts | TEXT | Paths to code, tests, screenshots |
| last_validated | TIMESTAMP | |

### workflows
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| name | TEXT | |
| business_id | UUID | FK → businesses |
| trigger_event | TEXT | lead_created, quote_requested, etc. |
| definition | JSONB | Workflow steps as JSON |
| status | TEXT | active, paused, deprecated |

### workflow_runs
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| workflow_id | UUID | FK → workflows |
| status | TEXT | pending, running, completed, failed, retrying |
| trigger_entity | TEXT | Entity type that triggered it |
| trigger_id | TEXT | Entity ID |
| started_at | TIMESTAMP | |
| completed_at | TIMESTAMP | |
| error | TEXT | |
| retry_count | INT | |

### approvals
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| type | TEXT | quote, message, task, workflow, agent |
| business_id | UUID | FK → businesses |
| entity_type | TEXT | |
| entity_id | TEXT | |
| status | TEXT | pending, approved, rejected, revised |
| risk | TEXT | low, medium, high |
| submitted_by | TEXT | |
| resolved_by | TEXT | |
| workflow_run_id | UUID | FK → workflow_runs (nullable) |

---

## 3. Real Workflows (Replace Sandbox Tests)

### WF-CU-001: Capital Upfitters Lead Intake
```
trigger: lead_created (from website/email/phone)
steps:
  1. intake-agent normalizes lead → writes to leads table
  2. jeff qualifies lead (fleet vs individual vs dealer)
  3. estimator-agent drafts quote
  4. approval required → enters approval queue
  5. ivan approves → quote marked as sent
  6. lead status → "quoted"
```

### WF-CU-002: Quote Draft Approval
```
trigger: quote_drafted
steps:
  1. estimator-agent creates line items
  2. rebate-analyst matches applicable rebates
  3. approval required → approval_center
  4. ivan approves or revises
  5. quote status → "approved" or "revised"
```

### WF-UP-003: Dealer Work Request
```
trigger: dealer_work_request
steps:
  1. portal-intake normalizes request
  2. fleet-tracker checks vehicle availability
  3. scheduler-agent assigns job slot
  4. approval required → ivan confirms
  5. dealer notified via portal
```

### WF-CU-004: Fleet Job Status Update
```
trigger: job_status_change
steps:
  1. fleet-tracker logs status change
  2. timeline updated in CRM
  3. client notified (email/SMS)
  4. if "complete" → invoicing triggered
```

### WF-CU-005: SEO Page Generation Approval
```
trigger: seo_content_requested
steps:
  1. ray-agent scrapes competitors + keywords
  2. gary-agent drafts SEO content
  3. steve-agent checks brand consistency
  4. approval required → ivan reviews
  5. published to capitalupfitters.com
```

### WF-AGENT-006: Agent Skill Validation
```
trigger: skill_assigned
steps:
  1. skill forge checks status
  2. if "Observed Only" → agent cannot use it
  3. agent reports: "Skill [name] is Observed Only — build required"
  4. rick builds → status → "Sandbox Operational"
  5. ivan validates → status → "Production Operational"
```

### WF-CU-007: Failed Vendor Lookup Retry
```
trigger: vendor_lookup_failed
steps:
  1. vendor-lookup hits timeout/404
  2. retry with alternate supplier
  3. if all fail → escalate to ivan
  4. ivan provides manual vendor or approves exception
```

---

## 4. Agent Accountability Dashboard

Each agent in the UI must now show:
| Field | Source |
|-------|--------|
| Assigned floor | `agents.floor_id → floors.name` |
| Assigned department | `agents.department_id → departments.name` |
| Active skill | `agents.active_skill` |
| Current task | `agents.current_task` |
| Last heartbeat | `agents.last_heartbeat` |
| Last successful output | `agents.last_success` |
| Last failed output | `agents.last_failure` |
| Approval requirements | `agents.approval_required` |
| Audit trail | Link to `audit_logs` filtered by agent |

This data comes from the **agents table** in Postgres, not from a static AGENT.md file.

---

## 5. Skill Forge Tracking

Every skill in the pool gets a forge_status field:
```
📖 Observed → 🔍 Parsed → 🧪 Simulated → ✅ Sandbox Operational → 🚀 Production Operational
```

Goal: Move every current skill through the forge to Production.

---

## 6. Dashboard Floor Separation

The pipeline dashboard UI must now show separate sections:
- **IVANKO OS Global** — All floors, global metrics
- **Capital Upfitters** — Floor 1 metrics (leads, quotes, jobs, fleet)
- **Upfit Portal** — Floor 2 metrics (dealer requests, portal users)
- **JOSH OS** — Internal shop operations
- **New Business / Idea Factory** — Planned floors

Each section has its own workflow queue, approval items, and agent assignments.

---

## 7. Validation Gates

PDB-002 is NOT Production Operational until ALL pass:

- [ ] 001_schema_migration.sql runs without errors
- [ ] All 8 migration files exist and are versioned
- [ ] Seed data populates all 18+ tables
- [ ] Dashboard reads from real Postgres tables via API
- [ ] WF-CU-001 through WF-CU-007 defined as JSON workflow files
- [ ] At least 3 workflows execute end-to-end with real entities
- [ ] Approvals affect workflow state (approve → next step, reject → stop)
- [ ] Failed workflows retry correctly (WF-CU-007)
- [ ] Agents table links to AGENT.md data
- [ ] Skill Forge status visible in dashboard
- [ ] Floor separation works in UI (CU / Portal / JOSH / Global)
- [ ] Audit log records every state change
- [ ] Screenshots of every dashboard panel with real data
- [ ] Logs of all 7 test workflow runs

---

## Implementation Order

1. Postgres schema + migration files
2. Seed data for all businesses, floors, agents, skills
3. Update pipeline API to read from Postgres
4. Add entity-triggered workflow engine
5. Create 7 real workflow JSON definitions
6. Run and validate each workflow
7. Update dashboard UI for floor separation + agent accountability
8. Add Skill Forge tracking to pool UI
9. Full validation suite
10. Status → 🚀 Production Operational

---

## Current Skill Pool Status — At Build Start

| Skill | Forge Status |
|-------|-------------|
| self-improving-agent | ✅ Sandbox Operational (ClawHub, tested) |
| approval-center | ✅ Sandbox Operational (workspace, local) |
| daily-briefing | ✅ Sandbox Operational (workspace, local) |
| pipeline-dashboard | ✅ Sandbox Operational (PDB-001, SQLite) |
| browser-automation | ✅ Sandbox Operational (Playwright installed) |
| lead-gen-system | 📖 Observed Only (Skool notes) |
| seo-optimiser | 📖 Observed Only (Skool notes) |
| ... 21 others | 📖 Observed Only |

**Goal by PDB-002 completion:** Move ALL skills out of 📖 Observed Only.
