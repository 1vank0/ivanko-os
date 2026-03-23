---
name: fleet-tracker
description: Track Capital Upfitters fleet vehicle jobs — status, timelines, client info, vendor notes, and completion. Use for any job-related query, update, or report.
---

# Fleet Tracker — Capital Upfitters

## Purpose
This skill manages all active and archived fleet vehicle upfitting jobs for Capital Upfitters. It is the source of truth for job status, client relationships, and vendor coordination.

## File Structure
All fleet data lives in the workspace under `fleet/`:
- `fleet/jobs/active.md` — All currently open jobs
- `fleet/jobs/completed/JOB-ID.md` — Individual completed job records
- `fleet/clients/CLIENT-NAME.md` — Client profiles and history
- `fleet/vendors/VENDOR-NAME.md` — Vendor contacts, pricing, reliability notes

## Job Record Format
When creating or updating a job record, use this format:

```markdown
# JOB-[ID]: [Client Name] — [Vehicle Type]
**Status:** [INTAKE | IN PROGRESS | WAITING ON PARTS | QUALITY CHECK | COMPLETE | BILLED]
**Client:** [Name, phone, email]
**Vehicle:** [Year, Make, Model, VIN if known]
**Upfit Type:** [Description of work]
**Intake Date:** [YYYY-MM-DD]
**Target Completion:** [YYYY-MM-DD]
**Actual Completion:** [YYYY-MM-DD or PENDING]
**Invoice Amount:** [$X,XXX]
**Payment Status:** [UNPAID | PARTIAL | PAID]

## Work Log
- [YYYY-MM-DD]: [What was done]

## Parts Needed
- [ ] [Part name] — [Vendor] — [Status]

## Notes
[Any relevant notes]
```

## Commands

### Create New Job
When Ivan says "new job", "intake", or "add a job":
1. Ask for: client name, vehicle info, upfit description, timeline
2. Assign next available JOB-ID (check active.md for highest current ID)
3. Create job record in active.md
4. Confirm creation to Ivan via summary

### Update Job Status
When Ivan says "update job [ID]" or "job [ID] status":
1. Read current job record
2. Apply update
3. Append to Work Log with today's date
4. If status changed to COMPLETE: move to completed/, archive in active.md

### Job Report
When Ivan says "job report", "active jobs", or "what's open":
1. Read fleet/jobs/active.md
2. Organize by status: URGENT (past due) → IN PROGRESS → INTAKE → WAITING
3. Format as clean table with: Job ID, Client, Vehicle, Status, Due Date
4. Highlight anything past due in 🔴

### Parts Chase
When Ivan says "parts status" or "what are we waiting on":
1. Scan all active jobs for unchecked parts items
2. Group by vendor
3. Report what's pending, what's late, what needs follow-up

## Heartbeat Integration
During every heartbeat check:
- Scan active.md for jobs with Target Completion in the past → flag 🔴
- Scan for jobs with no Work Log entry in 48+ hours → flag 🟡
- Count jobs by status and include in morning briefing
