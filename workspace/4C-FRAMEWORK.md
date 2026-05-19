# 4C Framework — IVANKO OS Standard Operating Procedure

**Effective:** Immediately. Supersedes all previous agent workflows.
**Enforced by:** Rick Sanchez (COO). Violations logged to `.learnings/ERRORS.md`.

---

## The Chain

Every agent operation MUST pass through all four gates. No shortcuts.

### 1. CONDITION — Establish Reality

Before any action, determine the current state:
- Does the target exist? (File, URL, directory, database)
- What's actually there? Read the data, check the response body, verify.
- HTTP 200 from a parked domain is NOT a live website.
- Empty directory is NOT a working pipeline.
- **Output:** One sentence stating the verified condition.

### 2. CAUSE — Diagnose Root

Why is this the condition?
- No site because domain was never connected to a host/CMS.
- Empty pipeline because no leads have come in.
- File says "template" because nothing was created yet.
- **Output:** One sentence stating the root cause.

### 3. CORRECTION — Plan and Skill-Gate

What needs to happen to fix it?
- **FIRST:** Check if the right skill is installed. If not:
  - Search ClawHub for available skills
  - Ask Ivan: "I need [skill] to do this. Found [option] on ClawHub. Install?"
  - OR if Ivan has existing data/accounts: "Do you have an account or data source I should learn from first?"
- **NEVER** proceed without the right capability.
- **Output:** Proposed correction + skill status.

### 4. CONFIRMATION — Verify

Was the fix effective?
- Show the result.
- Ask Ivan: "Is this correct?"
- If no response: log as pending confirmation.
- **Output:** Confirmed by Ivan / Pending confirmation / Failed.

---

## Examples

### BAD (no 4C — produces fake confidence)
```
User: "Scan capitalupfitters.com for SEO"
Agent: "HTTP 200 ✅ SEO looks good."
Reality: Parked domain. No site. No content. Report was worthless.
```

### GOOD (with 4C)
```
4C:
  CONDITION: capitalupfitters.com returns HTTP 200 but serves a Hostinger parked page — no website, no CMS, no content.
  CAUSE: Domain purchased but never connected to a website build.
  CORRECTION: I need an SEO skill to do proper analysis. Searching ClawHub...
    Found "seo-audit" with 8k installs. Ivan — install? Or do you have SEO data/accounts to point me to?
  CONFIRMATION: Pending Ivan's response.
```

---

## Integration With Other Systems

- **Skill Gate:** 4C's CORRECTION step triggers the skill verification protocol in SKILL-POOL.md
- **Heartbeat:** On each heartbeat, CONDITION = are there items to check? CAUSE = why is the pipeline empty/stalled?
- **Audit Log:** Every 4C-compliant action is logged with its full chain

---

*Last updated: 2026-05-16 — Rick Sanchez*
