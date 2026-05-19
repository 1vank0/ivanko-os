# IVANKO OS — Long-Term Memory v2.1

## System Identity
- **System Name:** IVANKO OS
- **Version:** 2.1 (consolidated 2026-05-16)
- **Architecture:** Mission Control layer over multiple business floors
- **Initialized:** 2026-03-23
- **Brain:** OpenClaw Gateway (model: deepseek/deepseek-v4-flash currently)
- **Original model:** Claude Opus 4.6 via OpenClaw Gateway

## Owner Profile
- **Name:** Ivan
- **Email:** ikobzei@gmail.com
- **Location:** Maryland, USA
- **Timezone:** America/New_York (EDT)
- **Role:** Solo operator — CEO of all floors
- **Primary channel:** Telegram (@854573218)
- **GTD system:** Ivan uses Todoist for personal tasks (not yet integrated)

## The Skyscraper

| Floor | Business | Status | Revenue |
|-------|----------|--------|---------|
| 🏢 F1 | Capital Upfitters | ACTIVE — Revenue Engine | $0 to date (no closed deals) |
| 🏪 F2 | Upfit Portal | BUILD PHASE | $0 |
| 🔧 F3 | HVAC | NOT LAUNCHED | — |
| 🧼 F4 | Power Washing | NOT LAUNCHED | — |
| 🚀 V | Ventures | IDEA PIPELINE | — |

## Capital Upfitters Facts
- **Services:** shelving, cargo management, wraps/graphics, lighting, partitions, ladder racks
- **Related entity:** Capital Wrappers (graphics division) — capitalwrappers.com
- **Website:** capitalupfitters.com — Hostinger parked page, NOT LIVE
- **Vendors:** *(none recorded yet — vendor-lookup skill available)*
- **Dealer relationships:** *(none recorded yet)*

## Ivan's Non-Negotiables (Business Rules)
1. Human approval for: all outbound comms, all quotes, all financial decisions
2. Agents are draft-only — nothing consequential goes out without Ivan's explicit approval
3. Data isolation between floors
4. Every agent action logged
5. Workflow states are sacred — nothing skips stages without a logged reason
6. No mock data — empty dirs stay empty until real data arrives

## Key Decisions Log
| Date | Decision |
|------|----------|
| 2026-03-23 | IVANKO OS v1 built. Verified against ChatGPT manifesto. |
| 2026-05-12 | v2 rebuilt with full skyscraper architecture, 20 agents, multi-business model. |
| 2026-05-13 | 4C Framework deployed — mandatory for all agent operations. |
| 2026-05-13 | Skill Gate protocol established — no fake capability. |
| 2026-05-13 | Capitalupfitters.com confirmed NOT live — parked Hostinger page only. |
| 2026-05-14 | Morning briefing, voice standup, weekly ops cron jobs disabled until real pipeline data exists. Jeff pipeline scan kept active (engine health monitoring). |
| 2026-05-14 | 3 cron jobs (jeff-pipeline-scan, gary-content-scan, ray-seo-scan) disabled due to Telegram delivery errors. Fix: use isolated agent-turn jobs with delivery announce for Telegram pushes. |
| 2026-05-14 | Workflow Engine deployed — Port 18790, 40 agents, 7 queues, 18 API endpoints. |
| 2026-05-14 | New Floor Generator operational — venture pipeline at `ventures/pipeline.md`. |
| 2026-05-16 | System consolidation: 14 files → ~6 files. AGENT-SKILL-ASSIGNMENTS, SKILL-PULL-PUSH-STANDARD, BLUEPRINT, executive-layer archived. |

## Personal Context
- **Aviation:** Cessna 172 owner/operator — FAA Part 91 — Maryland
- **Aviation interests:** Strobe lights, ELT antennas, avionics
- **Home/property:** EPDM flashing, silicone sealants — Lowe's/Home Depot Maryland
- **Finance:** E*TRADE — alert on >5% overnight portfolio swings

## Connected Tools & Integrations
- **GitHub:** github_mcp_direct connector active
- **Telegram:** Active — primary channel
- **Cron:** 7 jobs registered (see `openclaw cron list`) — 4 active, 3 disabled
- **Cron delivery pattern:** system events for in-session wake; isolated agent-turn + delivery announce for Telegram pushes

## Build Priority
1. Mission Control Dashboard ← BUILD FIRST
2. Capital Upfitters System — intake, quote, approval ← BUILD SECOND
3. Agent Framework — Intake Agent + Estimator Agent ← BUILD THIRD
4. Approval Center (Global) ← BUILD FOURTH

## Vendor Contacts
*(Populate as relationships are established)*
