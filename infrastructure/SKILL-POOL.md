# IVANKO OS — Agent Skill Pool
## THE SUPPLY CLOSET — Everything lives here. Nothing gets built or used without being in the pool first.
## Pull + Push. One source of truth.
## Last updated: 2026-05-16

---

## How It Works — Dual Mode

### PULL (Agent-Initiated)
1. Agent needs a capability → checks POOL
2. If skill exists with status "Operational" → pulls it, runs it, uses it
3. If skill status is "Observed Only" → agent reports: "Pattern known but not yet built — request build from Rick?"
4. If skill missing entirely → searches ClawHub → presents to Ivan → install only with approval

### PUSH (System-Initiated)
1. New training material ingested
2. I scan and extract actionable patterns → add to pool as "Observed Only"
3. I notify Ivan: "New pattern available — build it?"
4. Only after build + validation → status changes to "Operational"

---

## SKILL STATUS LEGEND

| Status | Meaning |
|--------|---------|
| ✅ **Operational** | Skill is built, tested, running. All 5 validation criteria met. |
| 📖 **Observed Only** | Training content ingested. Concepts documented. NO executable workflow, NO db schema, NO API connections, NO logs, NO tests, NO deployment proof. Status cannot advance without these artifacts. |
| ✅ **Sandbox Operational** | Skill is built, tested, running locally. SQLite/localhost/test data. Proves concept works. NOT connected to production IVANKO OS entities. |
| 🔧 **In Build** | Currently being constructed. |
| ❌ **Deprecated** | Replaced or no longer needed. |

---

## SKILL POOL — Registered Skills

### Source: ClawHub (installed)

| Skill | Status | Version | Verified | Used By |
|-------|--------|---------|----------|---------|
| self-improving-agent | ✅ Operational | latest | ✅ | Rick, All agents via hook |

### Source: IVANKO OS custom-built

| Skill | Status | Type | Created | Used By | Build Path |
|-------|--------|------|---------|---------|------------|
| approval-center | ✅ Operational | workflow | 2026-05-12 | Rick, Jeff, Estimator | — |
| capital-upfitters-crm | 📖 Observed Only | data | 2026-05-12 | Alex, Jeff, Fleet Tracker | Needs: SKILL.md → define data schema (leads, contacts, vehicles, messages) + file operations + search/query layer |
| fleet-tracker | 📖 Observed Only | data | 2026-05-12 | Jeff, Scheduler, Estimator | Needs: SKILL.md → job tracking structure, status transitions, notification hooks |
| inbox-monitor | 📖 Observed Only | integration | 2026-05-12 | Rick, Follow-Up | Needs: SKILL.md → IMAP connection, classification logic, draft response template |
| daily-briefing | ✅ Operational | reporting | 2026-05-12 | Rick | — |
| estimator-agent | 📖 Observed Only | workflow | 2026-05-12 | Estimator — price book has real rates 🟢 | Needs: SKILL.md → line-item calculation, labor rates, parts catalog, margin engine |
| intake-agent | 📖 Observed Only | workflow | 2026-05-12 | Intake — lead tracking structure ready 🟢 | Needs: SKILL.md → form parsing, field extraction, lead record creation |
| vendor-lookup | 📖 Observed Only | research | 2026-05-12 | Estimator, Fleet Tracker | Needs: SKILL.md → web search flow, price comparison template, vendor record creation |
| workflow-engine | ✅ Operational | workflow | 2026-05-14 | Port 18790 — 40 agents, 7 queues, 18 API endpoints | — |
| new-floor-generator | ✅ Operational | expansion | 2026-05-14 | Venture pipeline at `ventures/pipeline.md` | — |

### Source: Skool Training (AI Automations by Jack) — All 📖 Observed Only

None of these have been built, coded, tested, or integrated. They are patterns extracted from course content only.

| Skill | From Module | Description | Assigned To |
|-------|-------------|-------------|-------------|
| lead-gen-system | Business Systems | 8-channel lead gen: Apollo, Apify, email, cold call, YouTube, communities, network | Alex |
| pipeline-dashboard | ✅ Sandbox Operational | Built 2026-05-13 | SQLite DB, localhost, test workflows, SSE, heartbeat, retry. NOT production. | Jeff, Rick |
| social-media-os | Business Systems | 1:54h full course — Telegram → AI social automation | Gary |
| google-review-system | Business Systems | n8n + sentiment → auto-reply → upsell | Gary |
| seo-optimiser | Claude Skills | Claude-powered SEO audit + optimization | Ray |
| seo-website-auditor | Claude Skills | AI search + website SEO auditor | Ray |
| funnel-builder | Claude Skills | Build entire funnel with one prompt | Gary, Alex |
| multi-agent-memory | Claude Skills / Vault #172 | Shared brain for all agents | Karpathy |
| taproot-skill-tree | Claude Skills | Structured skill tree for agent growth | Karpathy, Grove |
| rag-architect | Claude Skills | RAG system design for any knowledge base | Karpathy, Ray |
| lead-scoring | Claude Skills | Score and prioritize leads | Alex |
| brand-design-system | Business Systems / Vault #170 | AI-powered brand design | Steve |
| client-playbook | Make Money | AntiGravity client acquisition pipeline | Alex |
| pricing-framework | Make Money | Build & Sell pricing + proposals | Buffett, Alex |
| onboarding-system | Business Systems | $27K AI onboarding: GHL → Supabase → Vercel | Jeff, Alex |
| $8k-website-builder | Business Systems / Vault #136 | AI website build + deploy pipeline | Steve, Ray |
| memory-system-pinecone | Vault #161 | Vector memory with infinite recall | Karpathy |
| claude-agentic-os | Vault #173 | Self-improving agent operating system | Musk |
| antigravity-deploy | Vault #140 | AntiGravity workflow deployment | Musk |
| dispatch-scheduler | External Curriculum | Scheduled + dispatch agent tasks | Musk, Jeff |
| glh-connector | Business Systems | GoHighLevel API/webhook integrations | Linus |
| custom-mcp-builder | External Curriculum | Build custom MCP servers | Linus, Musk |
| compliance-framework | External Curriculum | HIPAA/GDPR/security patterns | Grove |

---

## SKILL REQUEST PROTOCOL

When an agent needs a skill not in the pool:

1. Agent stops and reports: "I need [skill name] to complete this task — not in pool"
2. If similar pattern exists as 📖 Observed Only: "Pattern known but not built. Request build?"
3. If entirely missing: searches ClawHub → presents to Ivan → install only with approval
4. Only after approval → skill added to pool with status 🔧 In Build → then ✅ Operational

---

## VALIDATION CRITERIA (required for ✅ Operational)

A skill is NOT operational until all 5 are complete:

1. **Source evidence** — Exact lesson/file used, concepts extracted
2. **Operational architecture** — Inputs, outputs, APIs, deps, services, state handling
3. **Executable proof** — Working code, test run, output examples
4. **Integration proof** — Which agents use it, which tables, which triggers
5. **Validation test** — Real run with expected vs actual results

---

## POOL MAINTENANCE
- Skills marked 📖 for >30 days with no build → review if still needed
- Skills with ClawHub updates flagged for upgrade
- New training → added as 📖 immediately
- Build request from Ivan → moved to 🔧 In Build

---

## APPENDIX — Full Agent Skill Assignments (Archived Reference)

Each agent below has been mapped from Skool training (AI Automations by Jack) and ClawHub skills. These are not active tasks — they are known patterns available to build on demand.

---

### 🚛 Jeff (Ops Pipeline)
**Known patterns:** pipeline bottleneck detection, multi-touch follow-up sequences, onboarding workflow automation, ops monitoring UI
**Pulls from pool:** `pipeline-dashboard`✅, `onboarding-system`📖, `dispatch-scheduler`📖, `workflow-engine`📖

---

### 🧲 Alex (Revenue Conversion)
**Known patterns:** 8-channel lead gen (Apollo, Apify, email, cold call, YouTube, communities, referrals), ICP targeting, follow-up automation, offer packaging, lead scoring
**Pulls from pool:** `lead-gen-system`📖, `lead-scoring`📖, `client-playbook`📖, `pricing-framework`📖, `funnel-builder`📖, `capital-upfitters-crm`📖

---

### 📣 Gary (Content & Attention)
**Known patterns:** automated social media OS, Google review pipeline (sentiment → auto-reply → upsell), AI content funnel, brand-consistent design, SEO-optimized content
**Pulls from pool:** `social-media-os`📖, `google-review-system`📖, `funnel-builder`📖, `seo-optimiser`📖, `brand-design-system`📖

---

### 🔬 Ray (SEO / GEO / AEO)
**Known patterns:** Claude-powered SEO audit, AI search optimization (GEO), RAG-based website auditor, complete SEO tech stack (meta, schema, sitemap, Core Web Vitals), website + SEO pipeline
**Pulls from pool:** `seo-optimiser`📖, `seo-website-auditor`📖, `rag-architect`📖, `$8k-website-builder`📖, `capital-upfitters-crm`📖

---

### 🎨 Steve (Brand & Design)
**Known patterns:** AI-powered brand design (AntiGravity + Claude Code), 25+ design tool catalogue, 3D website pipeline, HTML presentation builder, brand consistency enforcement
**Pulls from pool:** `brand-design-system`📖, `$8k-website-builder`📖, `multi-agent-memory`📖

---

### 💰 Buffett (Finance)
**Known patterns:** AI-powered pricing framework (Build & Sell), token cost optimization (model routing), SaaS discount tracking ($3M+ deals), margin analysis
**Pulls from pool:** `pricing-framework`📖, `self-improving-agent`✅, `compliance-framework`📖

---

### 🧪 Karpathy (AI Engineering)
**Known patterns:** 3-level memory architecture (context → project → long-term), Pinecone vector memory, NotebookLM integration, multi-agent shared memory, Taproot skill tree, subagent critic loop, custom MCP servers
**Pulls from pool:** `multi-agent-memory`📖, `taproot-skill-tree`📖, `rag-architect`📖, `memory-system-pinecone`📖, `claude-agentic-os`📖, `custom-mcp-builder`📖

---

### 🏗️ Linus (Backend & Data)
**Known patterns:** GoHighLevel API/webhook integration, Microsoft Office automation, custom MCP server, n8n data pipelines
**Pulls from pool:** `glh-connector`📖, `custom-mcp-builder`📖, `compliance-framework`📖

---

### ⚡️ Musk (Infrastructure & Automation)
**Known patterns:** self-improving agent OS, AntiGravity deployment, ClawdBot task execution, dispatch + scheduled tasks, autonomous critic loop
**Pulls from pool:** `claude-agentic-os`📖, `antigravity-deploy`📖, `dispatch-scheduler`📖, `custom-mcp-builder`📖, `self-improving-agent`✅

---

### 📋 Grove (Process & Compliance)
**Known patterns:** AI-powered SOP creation (Claude + Obsidian), compliance monitoring (HIPAA/GDPR), skill documentation standards, process audit automation, security audit workflows
**Pulls from pool:** `taproot-skill-tree`📖, `compliance-framework`📖, `self-improving-agent`✅, `workflow-engine`📖

---

### 👤 Rick (COO — Orchestration)
**Everything applies.** Responsibilities: orchestration, integration, quality control.
**Core absorbed frameworks:** S.P.E.E.D.Y., multi-agent memory, event-driven workflow, enterprise data modeling, operational UI/UX, 4C methodology

---

### Build Priority Reference (from original mapping)
| Priority | Agent | What to Build First |
|----------|-------|---------------------|
| 1 | 🚛 Jeff | Pipeline health dashboard with n8n workflow patterns |
| 2 | 🧲 Alex | Lead gen system with ICP targeting + Apollo/Apify integration |
| 3 | 📣 Gary | Automated social media + Google review pipeline |
| 4 | 🔬 Ray | SEO audit skill for capitalupfitters.com |
| 5 | ⚡️ Musk | Self-improving agent loop for all agents |
| 6 | 🧪 Karpathy | Multi-agent shared memory system |
| 7 | 🎨 Steve | Brand design system for website build |
| 8 | 📋 Grove | SOP automation + process audit |
| 9 | 💰 Buffett | Pricing framework + token cost optimization |
| 10 | 🏗️ Linus | GoHighLevel integration + data pipeline |
