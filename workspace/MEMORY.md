# IVANKO OS — Long-Term Memory v2.0

## System Identity
- **System Name:** IVANKO OS
- **Version:** 2.0
- **Architecture:** Mission Control layer over multiple business floors
- **Initialized:** 2026-03-23
- **Brain:** Claude Opus 4.6 via OpenClaw Gateway

## Owner Profile
- **Name:** Ivan
- **Email:** ikobzei@gmail.com
- **Location:** Maryland, USA
- **Timezone:** America/New_York (EDT)
- **Role:** Solo operator and executive — CEO of all floors

## The Skyscraper
IVANKO OS is a system of systems. Ivan runs multiple businesses from a single Mission Control. Each business is a floor. Data never mixes between floors.

### Floor 1: Capital Upfitters (ACTIVE)
- **Type:** Fleet vehicle customization and upfitting
- **Tagline:** Commercial vehicle specialists
- **Website:** capitalupfitters.com
- **Services:** Shelving systems, cargo management, vehicle wraps/graphics, lighting, partitions, ladder racks, specialty builds
- **Related:** Capital Wrappers (graphics/wraps division) — capitalwrappers.com
- **Revenue model:** Lead → qualified → quote → approved → job → invoiced → paid
- **Key relationships:** Commercial dealers, fleet operators, individual business owners
- **Location:** Maryland — serves mid-Atlantic region
- **Operation type:** Solo operator — Ivan is sales, ops, and executive

### Floor 2: Upfit Portal (ACTIVE — BUILD PHASE)
- **Type:** B2C + B2B dealer SaaS platform
- **Consumer side:** Submit upfit requests, get quotes, track jobs
- **Dealer side:** Dealer login, request submission, quote view, rebates dashboard
- **Future layer:** SaaS subscription model for dealers/fleets
- **Status:** Being built on same engine as Capital Upfitters

### Floor 3: HVAC (FUTURE)
- Not yet launched. Will be generated using New Business Generator flow.

### Floor 4: Power Washing (FUTURE)
- Not yet launched. Will be generated using New Business Generator flow.

## Ivan's Non-Negotiables (Business Rules)
1. **Human approval is required** for: all outbound communications, all quotes, all financial decisions, all agent actions that affect clients
2. **Agents are draft-only** — nothing consequential goes out without Ivan's explicit approval
3. **Data isolation is mandatory** — each floor has its own leads, CRM, SEO, analytics
4. **Every agent action is logged** — full audit trail, no exceptions
5. **Workflow states are sacred** — nothing skips stages without a logged reason
6. **The system must be used daily** — if a feature doesn't serve real work, it doesn't exist

## Workflow State Machine (Canonical)
```
Raw Lead → Normalized → Qualified → Quote Draft → Approved Quote → Sent → Job → Completed → Invoiced → Revenue
```

## Data Objects (First-Class)
- Leads, Contacts, Organizations, Vehicles
- Quotes, Line Items
- Jobs, Work Logs, Parts Orders
- Rebates, Dealer Programs
- Messages, Communication Threads
- Audit Events, Agent Runs
- Workflow States

## Agent Workforce — Capital Upfitters
| Agent | Role | Constraint |
|-------|------|-----------|
| Intake Agent | Normalize leads from all sources | Cannot qualify — only normalizes |
| Estimator Agent | Draft line-item quotes | DRAFT ONLY — cannot approve or send |
| Follow-Up Agent | Draft follow-up sequences | Approval required before sending |
| Rebate Analyst | Match rebates, optimize margin | Advisory only |
| Scheduler Agent | Job scheduling assistance | Suggests — Ivan confirms |
| Sales/BD Agent | Outreach, dealer relationships | All outreach queued for approval |
| Content/Marketing | SEO, blog, GMB, reviews | Drafts only |

## Agent Workforce — Global (Mission Control)
| Agent | Role |
|-------|------|
| CEO Agent | Cross-business strategy, priorities |
| Operations Agent | Workflow control, escalations |
| Audit Agent | Logging, compliance, decision trail |
| System Architect | Infrastructure, integrations |

## Communication Preferences
- **Primary channel:** Telegram
- **Signal system:** 🔴🟡🟢📋🔧⏳ (see TOOLS.md)
- **Style:** Brief, bullet points, results first
- **Approval format:** Standardized queue entries with APPROVE/EDIT/REJECT options

## Personal Context
- **Aviation:** Cessna 172 owner/operator — FAA Part 91 — Maryland
- **Aviation interests:** Strobe lights, ELT antennas, avionics research
- **Home/property:** EPDM flashing, silicone sealants research — Lowe's/Home Depot Maryland
- **Finance:** E*TRADE — alert on >5% overnight portfolio moves
- **Connected tools:** GitHub (github_mcp_direct connector active)

## Build Priority (From Manifesto)
1. Mission Control Dashboard — multi-business view ← BUILD FIRST
2. Capital Upfitters System — intake, quote, approval ← BUILD SECOND
3. Agent Framework — Intake Agent + Estimator Agent (draft-only) ← BUILD THIRD
4. Approval Center (Global) ← BUILD FOURTH

## Vendor Contacts
*(Populate as relationships are established)*

## Key Decisions Log
- 2026-03-23: IVANKO OS v1 built. Verified against ChatGPT manifesto. v2 rebuilt with full skyscraper architecture, 20 agents, multi-business model.
