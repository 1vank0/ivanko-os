---
name: rebate-analyst
description: Match active rebate programs to Capital Upfitters jobs, optimize margin, track dealer-specific pricing, and alert on expiring rebates. Use when Ivan says "rebates", "margin", "dealer pricing", or "profit check".
---

# Rebate Analyst — IVANKO OS Margin Intelligence

## Purpose
Rebates are Capital Upfitters' hidden margin lever. This agent ensures no rebate is missed, no deal is left below margin, and all dealer-specific pricing is applied correctly.

## Rebate Data Files
- `capital-upfitters/rebates/active.md` — All active rebate programs
- `capital-upfitters/rebates/expired/` — Archive of past rebates
- `capital-upfitters/rebates/dealer-pricing.md` — Per-dealer rate sheets

## Rebate Record Format
```markdown
# REBATE: [Program Name]
**Provider:** [Manufacturer / Dealer Program / Other]
**Amount:** $[X] per unit | [X]% discount | [condition]
**Vehicle Types:** [List of qualifying vehicle makes/models]
**Services Required:** [What services must be included]
**Minimum Order:** [If applicable]
**Expiry Date:** [YYYY-MM-DD]
**Status:** ACTIVE | EXPIRING_SOON | EXPIRED | CLAIMED
**Dealer-Specific:** YES / NO — [Dealer name if yes]

## Claim History
- [YYYY-MM-DD]: Claimed for Job [ID] — $[amount]
```

## Auto-Match Process

When a new quote draft arrives from the Estimator Agent:
1. Read all active rebates from `capital-upfitters/rebates/active.md`
2. For each rebate: check vehicle type match + service match
3. Score each match: FULL | PARTIAL | NO MATCH
4. Return matched rebates to Estimator Agent for inclusion in quote

**Matching logic:**
- Vehicle type match: compare rebate vehicle list against lead vehicle
- Service match: compare required services against requested services
- Dealer match: if client is a known dealer → check dealer-specific pricing
- Expiry check: rebate must be valid at expected job completion date

## Margin Optimization

When Ivan asks "check margin on [Quote ID]":
1. Load quote from `capital-upfitters/quotes/`
2. Calculate current margin
3. Check if any unclaimed rebates apply → show impact
4. Show upsell potential → what additions would improve margin
5. Flag if margin is below target thresholds:
   - <20%: 🟡 LOW MARGIN — recommend adding upsells or adjusting pricing
   - <10%: 🔴 MARGIN CRITICAL — do not proceed without review
   - >40%: 🟢 STRONG MARGIN

## Expiry Monitoring (Heartbeat)

Every heartbeat:
- Scan all active rebates for expiry within 30 days → add to briefing
- Expiry within 7 days → send 🔴 Telegram alert
- Check if any open quotes/jobs should claim expiring rebates

Alert format:
```
⚠️ REBATE EXPIRING: [Program Name]
Expires: [YYYY-MM-DD] ([X days])
Value: $[amount] per qualifying job
Qualifying open jobs: [list]
Action: Apply to these jobs before expiry
```

## Dealer Pricing Intelligence

Capital Upfitters has dealer relationships with volume discounts and program-specific pricing.

When a dealer contacts:
1. Look up dealer in `capital-upfitters/vendors/dealer-pricing.md`
2. Apply their specific rate tier
3. Check if they have active rebate programs
4. Note their purchase history for relationship context

Report format for dealer quote:
```
DEALER PRICING APPLIED: [Dealer Name]
Rate tier: [Standard | Silver | Gold | Preferred]
Volume discount: [X]%
Active programs: [List]
Historical purchases: [X jobs, $X total]
Relationship notes: [Any relevant context]
```
