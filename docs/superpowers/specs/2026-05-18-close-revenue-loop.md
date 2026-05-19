# Close the Revenue Loop — Lead → Quote Pipeline

## Goal
Create a working end-to-end pipeline that takes a real lead format through intake → estimation → approval → draft quote output. Ivan can see the quote in the approval queue and approve/reject.

## Current State
- **Intake Agent skill** — exists, reads leads, normalizes fields
- **Estimator Agent skill** — exists, builds quotes from line items
- **Approval Center skill** — exists, manages approval queue
- **Pipeline DB** — has all tables (leads, quotes, approvals, etc.)
- **Missing:** No API endpoint to submit a lead that triggers the full flow, no lead intake form, no automated estimator invocation

## What to Build (in order)

### 1. Lead Intake API endpoint
- POST /api/leads — accepts lead data, normalizes, inserts into pipeline.db
- Returns lead ID + normalized data
- Triggers: creates a queue event for estimator

### 2. Auto-estimate trigger
- When a lead enters quote_draft stage, estimator-agent skill generates a quote
- Quote inserted into pipeline.db with status 'draft'
- Approval queue entry created

### 3. Approval → UI flow
- Approval shows in dashboard pending count
- Ivan can see the quote draft on /approvals page

## Files
- `pipeline/server.js` or `pipeline/api/leads.js` — intake endpoint
- Pipeline DB schema already has everything needed
- Existing skills already have the logic — just need to wire them together
