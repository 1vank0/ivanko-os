# ⏳ Approval Queue — Pending Items
_Last updated: 2026-05-13 08:00 EDT_

---

## Pipeline Health Flag — Jeff Scan 🔴

**Summary:** Stale lead file detected — `active.md` untouched for 13h
**Business:** Capital Upfitters
**Entity:** `capital-upfitters/leads/active.md`
**Scanner:** Jeff (Pipeline Health)
**Risk level:** LOW

**Details:**
- `active.md` in `capital-upfitters/leads/` is 13 hours old with no new leads
- File contains only a template/table header (no real leads)
- 0 actual leads in pipeline, 0 quotes, 0 active jobs
- No bottleneck — the pipeline is empty, not stuck

**Options:**
- ✅ Approve — acknowledge, no action needed (pipeline is clean)
- 🔧 Action — auto-update timestamp to reset stale flag
