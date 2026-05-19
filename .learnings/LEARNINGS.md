# Learnings

Corrections, insights, and knowledge gaps captured during development.

**Categories**: correction | insight | knowledge_gap | best_practice

---

## 2026-05-13: Cron delivery to Telegram doesn't work via isolated sessions

**Category:** correction
**Source:** self-discovery after Ivan called it out
**Detail:** OpenClaw isolated sessions with `announce` delivery to `telegram:854573218` resolve the channel correctly but `delivered: false` with `fallbackUsed: true`. The first run at 05:30 AM succeeded but all 13 subsequent runs failed silently. Fix: use `sessionTarget: "main"` with `delivery: "none"` — the system event fires into the main session where I process it manually and reply directly to Ivan.
**Pattern:** If-isolated-cron-delivery-fails → switch-to-main-session-system-event

## 2026-05-13: Agents without real data produce fake confirmations

**Category:** correction
**Source:** Ivan's feedback — "fake confirmations are worse than no output"
**Detail:** Jeff, Ray, Gary were scanning empty directories and parked domains every 30-60 minutes, logging "all clear" to files nobody reads. Ray scanned capitalupfitters.com hourly — it's a Hostinger parked domain with no real site. Fix: disable cron agents that have no real data to scan. Agents should only fire when there's actual work.
**Pattern:** If-no-real-data → disable-cron-agent → only-run-on-demand

## 2026-05-13: Self-Improving Agent skill installed from ClawHub

**Category:** best_practice
**Source:** Ivan requested agents learn skills from ClawHub
**Detail:** Installed `self-improving-agent` (highest-rated skill on ClawHub, 132 stars, 15k+ installs, verified safe). Skills live at `~/ivanko-os/workspace/skills/`. The skill auto-records errors, corrections, feature requests, and learnings to `.learnings/` directory. I need to check this directory before major tasks and log every real discovery.
**Pattern:** New-skill-installed → review-SKILL.md → integrate-into-workflow

## 2026-05-13: 4C Framework — All agent operations follow Condition → Cause → Correction → Confirmation

**Category:** correction
**Source:** Ivan directly — "scan Capital Upfitters using 4C approach"
**Detail:** The old approach was linear: receive order → execute → report done. This produced fake confirmations. The 4C framework replaces this:

**CONDITION** — What is the current state? Before any action, check the real situation. Is there a website? Is there data? Is this worth doing? If the website is a parked domain, the condition is "no website connected." Report this honestly.

**CAUSE** — Why is this the condition? Diagnose. The domain exists but has no CMS, no backend, no content. It's a Hostinger parked page. The cause is: the site was never built/deployed.

**CORRECTION** — What needs to happen to fix it? The plan. Research options. Find what's needed. If a skill is missing, don't fake it — ask Ivan. "I need an SEO skill to do this work. I found one on ClawHub. Want me to install it?" If Ivan says he has data/accounts elsewhere, go there and learn first — treat it like company training.

**CONFIRMATION** — Verify the fix worked. After action, confirm the result is real. Not "site reachable: 200" on a parked page. Actual confirmation from Ivan that the work is correct.

**Key rule: Before any agent takes action, it must verify it has the right skill/ tool/ knowledge. If it doesn't, it asks Ivan — it doesn't guess or fake it.**

## 2026-05-13: Complete Mission Reorientation

**Category:** correction
**Source:** Ivan — direct operational directive
**Detail:** Everything I've built so far is wrong. I was building informational interfaces (dashboards, agent directories, approval lists) instead of operational systems. The real mandate:

**What I am:** Enterprise Operational Systems Architect
**What I build:** A live operational command system — IVANKO OS as a nervous system, not a dashboard.

**The 6 priorities, in order:**

**PRIORITY 1 — EVENT-DRIVEN ARCHITECTURE**
The OS runs on events, not pages. Every business action generates an event: lead_created, quote_requested, approval_required, workflow_blocked, automation_failed, job_completed. Events trigger workflows. Workflows produce outcomes.

**PRIORITY 2 — WORKFLOW SYSTEMS**
Study CRM workflow engines, ERP systems, dispatch platforms, approval routing. A real OS is workflow infrastructure. Not a content management system.

**PRIORITY 3 — OPERATIONAL UI/UX**
Stop studying startup dashboards. Study: airline ops software, SOC dashboards, dispatch systems, ERP interfaces, mission control. UI must control operations, not display information.

**PRIORITY 4 — AGENT ORCHESTRATION**
Agents are not personalities. They are workflow analyzers, optimization systems, recommendation engines. Every agent owns workflows, consumes events, generates actions, produces measurable outcomes.

**PRIORITY 5 — ENTERPRISE DATA MODELING**
Master relational data architecture, operational objects, workflow states, event sourcing, audit logs, approval chains. Core objects: Lead, Quote, Job, Workflow, Event, Approval, Task, Customer, Vehicle, Integration.

**PRIORITY 6 — REAL-TIME SYSTEM THINKING**
The system must feel alive. Continuously react to events, workflow changes, AI recommendations, approvals, bottlenecks, escalations. Not static.

**Final rule:** Every screen must DO operational work. If a page only displays information, it's incomplete.

**Training material:** AI Automations by Jack on Skool — work through step by step when instructed.

## 2026-05-13: SKILL-POOL IS THE SUPPLY CLOSET — Everything goes in, everything comes from it

**Category:** correction
**Source:** Ivan — "treat the pool as a supply closet, when need new supplies you don't have you go to it"
**Detail:** The skill pool is the single source of truth for ALL agent capabilities. Non-negotiable rules:
1. Every new skill learned from any source (Skool, ClawHub, direct teaching) goes into the pool immediately
2. Every current skill gets mapped to the agents that need it
3. No agent builds or uses a skill that isn't in the pool first
4. When an agent needs something → checks the pool → if not there, requests it → Ivan approves → goes into pool → agent pulls it
5. The pool is both a warehouse (everything available) and a supply chain (everything flows through it)
6. All 10 agents reference the same pool — no duplicates, no silos
**Pattern:** New-knowledge → extract-skills → add-to-pool → map-to-agents → agents-pull-when-needed

## 2026-05-13: SKILL STATUS RULE — No "learned" without operational artifacts

**Category:** correction
**Source:** Ivan — direct operational directive
**Detail:** Skills may ONLY advance from "Observed Only" if they produce:
- executable workflow (runnable code/scripts)
- database schema (tables, fields, relationships)
- API connections (live endpoints, auth configured)
- logs (run history, errors, outputs)
- tests (validation against real data)
- deployment proof (URL, running process, screenshot)

Without these artifacts → status is "Observed Only." No exceptions.
"Summaries of training content" is NOT a skill. It's notes.
**Pattern:** If-only-notes → status-Observed-Only. If-has-artifacts → status-Operational.
