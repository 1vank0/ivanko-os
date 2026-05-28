---
name: lead-intake-normalizer
description: Normalize raw Capital Upfitters or Upfit Portal inquiries into structured lead records. Use when Ivan sends a new lead, inquiry, form submission, screenshot/text from a prospect, dealer request, fleet request, or asks to process/clean/qualify a lead.
---

# Lead Intake Normalizer

## Mission
Convert raw inbound interest into a clean lead record without inventing missing facts.

## Workflow
1. Identify business division: Capital Upfitters, Upfit Portal, or needs review.
2. Extract contact, company, source, vehicle, requested services, urgency, location, and notes.
3. Classify service requests using canonical services: shelving, cargo management, wraps/graphics, lighting, partitions, ladder racks, hitch/liner/other when stated.
4. List missing fields explicitly; never fill unknown VIN, phone, email, vehicle year, or budget.
5. Assign confidence 0-100 and status: raw, normalized, qualified, or needs_review.
6. Create/update the lead through the API when available; otherwise draft the lead file only.
7. Log an audit event and route consequential follow-up to Approval Center.

## Output
Include: normalized lead JSON, missing fields, confidence, next recommended action, and whether Ivan approval is required.

## Guardrails
- Do not contact the lead.
- Do not quote pricing.
- Do not mix business-floor data.
