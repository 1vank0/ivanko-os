# Learnings

Corrections, insights, and knowledge gaps captured during development.
**Categories**: correction | insight | knowledge_gap | best_practice

---

## [LRN-20260514-001] No-mock-data principle

**Logged**: 2026-05-14T17:25:00Z | **Resolved**: 2026-05-16
**Priority**: high | **Area**: config

### Summary
IVANKO OS operates on real data only. Empty directories stay empty until real data arrives.

### Details
System was generating fake confirmations (e.g. "all clear") when scanning empty directories.

### Resolution
- Applied to HEARTBEAT.md v2.1 — all data-dependent checks now skip silently when directories are empty
- Applied to SOUL.md — "No mock or placeholder data" operating principle documented
- MEMORY.md now reflects $0 revenue, parked domain, and empty pipeline (doesn't fake it)
- Tags: core_principle, data_integrity

---

## [LRN-20260514-002] 4C Framework is mandatory

**Logged**: 2026-05-14T17:25:00Z | **Resolved**: 2026-05-16
**Priority**: high | **Area**: config

### Summary
Every agent operation must pass through CONDITION → CAUSE → CORRECTION → CONFIRMATION.

### Details
Before the 4C Framework was deployed, agents were scanning empty data and reporting success.

### Resolution
- 4C-FRAMEWORK.md now includes integration notes linking to SKILL-POOL.md and HEARTBEAT.md
- SOUL.md references 4C-FRAMEWORK.md as the canonical source instead of duplicating it
- Agent output format in TOOLS.md requires 4C in every agent output
- Tags: process, framework

---

## [LRN-20260514-003] Skill Gate — no fake capability

**Logged**: 2026-05-14T17:25:00Z | **Resolved**: 2026-05-16
**Priority**: high | **Area**: config

### Summary
Agents must never proceed without the right capability.

### Details
Multiple skills listed as "Observed Only" in the pool were being referenced as if operational.

### Resolution
- SKILL-POOL.md now has build paths for all 📖 Observed Only skills — clear what's needed to advance to ✅ Operational
- SKILL-POOL.md consolidated into single source of truth (AGENT-SKILL-ASSIGNMENTS.md archived into appendix)
- Skill Request Protocol in SKILL-POOL.md is the canonical gate
- Tags: process, skill_gate

---

## [LRN-20260514-004] Cron delivery to Telegram

**Logged**: 2026-05-14T17:25:00Z | **Resolved**: 2026-05-16
**Priority**: high | **Area**: infra

### Summary
Cron jobs using `sessionTarget: "main"` with `kind: "systemEvent"` wake the session but don't auto-deliver to Telegram.

### Details
3 jobs disabled due to 8 consecutive delivery errors.

### Resolution
- HEARTBEAT.md v2.1 includes explicit "Cron Delivery Pattern" section with both patterns documented
- Current active jobs reconfigured:
  - Jeff pipeline scan → system event (in-session)
  - Audit maintenance → system event (in-session)
  - GitHub monitor → system event (in-session)
  - Morning briefing, voice standup, weekly ops → disabled until real data exists
- Tags: infra, cron, delivery

---

## [LRN-20260514-005] Check if target actually exists before scanning

**Logged**: 2026-05-14T14:25:00Z | **Resolved**: 2026-05-16
**Priority**: high | **Area**: config

### Summary
Cannot scan a website that doesn't exist. HTTP 200 from parked domain is not a live site.

### Details
SEO pings against capitalupfitters.com assumed it was live because HTTP 200. Response body was never checked.

### Resolution
- Added to 4C-FRAMEWORK.md examples section — "HTTP 200 from a parked domain is NOT a live website"
- MEMORY.md explicitly lists capitalupfitters.com as "Hostinger parked page, NOT LIVE"
- No more scanning assumptions — every target verified in CONDITION step
- Tags: data_integrity, scanning, 4C

---

## [LRN-20260514-006] Cron jobs that report on empty data are noise

**Logged**: 2026-05-14T14:25:00Z | **Resolved**: 2026-05-16
**Priority**: high | **Area**: config

### Summary
Cron jobs waking the session to report "no jobs, no leads" produce noise, not value.

### Resolution
- HEARTBEAT.md v2.1 — all data-dependent checks fire only when data exists
- Morning briefing, voice standup, weekly ops → disabled until pipeline has data
- Jeff pipeline scan → stays active (engine health has value even at zero)
- Audit maintenance → stays active (housekeeping runs regardless)
- Tags: noise, cron, efficiency

---

## [FEAT-20260514-001] New Idea intake system

**Logged**: 2026-05-14T14:25:00Z | **Status**: pending
**Priority**: high | **Area**: config

### Requested Capability
A way to submit a new business idea and assign specific agents to work on it.

### Current State
New Floor Generator skill exists as documentation. Venture pipeline at `ventures/pipeline.md` exists as a file. No interactive intake form or "work on this idea" flow.

### Suggested Next Step
Build an agent-accessible idea intake workflow — Ivan says "new business idea" → agent parses the idea → creates pipeline entry → assigns agents → reports back. The pipeline.md structure exists; the interactive flow doesn't.

- Tags: feature, intake, expansion
