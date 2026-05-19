---
name: new-floor-generator
description: Launch a new business floor in IVANKO OS. Takes an idea through market research, business definition, system auto-creation, and SEO deployment. Use when Ivan says "new business idea", "add a floor", or "validate [business type]".
---

# New Floor Generator — IVANKO OS Expansion Engine

## Purpose
Ivan has one idea input. The system does the validation, builds the structure, and presents a launch-ready floor. Ivan decides to open it or not.

## New Floor Generation Flow

```
IDEA INPUT
    ↓
Market Research Agent — demand, pricing, competitors, local market
    ↓
Competitor Analysis Agent — landscape, gaps, positioning opportunities
    ↓
Business Builder Agent — services, pricing structure, target audience
    ↓
Ivan Reviews & Approves Business Definition
    ↓
System Auto-Creation — CRM schema, lead pipeline, quote templates, SEO structure
    ↓
SEO Agent — website pages, blog strategy, GMB setup guide, local pages
    ↓
Offer Creator Agent — pricing packages, service bundles
    ↓
Ivan Reviews & Approves Launch Plan
    ↓
FLOOR LAUNCH — business becomes active in IVANKO OS Mission Control
```

## Step-by-Step Instructions

### Step 1: Idea Input
Ivan says: "New floor idea: [Business Type] in [Location]"

IVAN captures:
- Business type (HVAC, Power Washing, Landscaping, etc.)
- Target geography (Maryland, specific counties, radius)
- Ivan's initial hypothesis about the opportunity

### Step 2: Market Research (Market Research Agent)
Research prompt: For [Business Type] in [Location]:
1. Estimated annual market size (local)
2. Average job value (low / mid / high ticket)
3. Lead volume potential (monthly searches for related terms)
4. Top 5 local competitors — name, website, estimated revenue, reviews
5. Pricing benchmarks — what competitors charge
6. Demand signals — seasonal patterns, growth trends
7. Entry barriers — licensing, equipment, certifications needed

Output saved to: `expansion/[business-type]/market-research-YYYYMMDD.md`

### Step 3: Business Definition (Business Builder Agent)
Based on market research, define:
- Exact services offered (specific, not generic)
- Pricing structure (per service, per job, packages)
- Target customer profile
- Differentiator vs. competitors (why would someone choose this over established players?)
- Required resources (equipment, licensing, staff)
- Estimated startup cost range
- Estimated month 3 / month 12 revenue potential

Output saved to: `expansion/[business-type]/business-definition.md`

### Step 4: Ivan Reviews
Present research + business definition to Ivan:
```
🚀 NEW FLOOR PROPOSAL: [Business Type]

MARKET OPPORTUNITY:
• Market size: $[X]M local
• Avg job value: $[X]-$[X]
• Est. monthly leads: [X]
• Top competitor gap: [specific gap]

PROPOSED BUSINESS:
• Services: [list]
• Starting price: $[X]
• Target: [customer profile]
• Differentiator: [why us]
• Startup cost est.: $[X]-$[X]
• Month 3 revenue target: $[X]
• Month 12 revenue target: $[X]

DECISION:
LAUNCH [business] — proceed to build
HOLD [business] — save for later
REJECT [business] — not a fit
```

### Step 5: Auto-Create Floor Structure (If Approved)

Create workspace structure:
```
[business-name]/
├── leads/
│   └── active.md
├── clients/
├── quotes/
├── jobs/
│   └── active.md
├── vendors/
├── rebates/
├── seo/
│   ├── pages.md
│   ├── blog-calendar.md
│   └── gmb-strategy.md
└── pricebook.md
```

Populate pricebook.md with researched pricing.
Create lead pipeline with appropriate status stages.
Register new floor in `MEMORY.md` under "The Skyscraper."

### Step 6: SEO Foundation (SEO Agent)
Generate:
- 10 target keywords (local intent, commercial)
- 5 website page outlines (home, services, locations, about, contact)
- 6-month blog content calendar (12 posts)
- Google My Business strategy and category recommendations
- 3 local/geo-target page outlines ("HVAC [City]", "HVAC [Neighborhood]")

### Step 7: Floor Activation
Add to `MEMORY.md` under active businesses.
Add to `HEARTBEAT.md` monitoring checklist.
Add floor card to Mission Control dashboard.
Notify Ivan: `🟢 FLOOR LAUNCHED: [Business Name] is now active in IVANKO OS`

## Idea Submission
To submit a new business idea, simply tell me:

> "New idea: [Business Type] — [one-line concept]"

I will:
1. Create a venture file in `ventures/active/`
2. Add it to the pipeline at `ventures/pipeline.md`
3. Assign the appropriate agents based on venture type
4. Begin market research automatically

## Current Floor Status
- Capital Upfitters: ACTIVE (Floor 1)
- Upfit Portal: ACTIVE (Floor 2 — build phase)
- HVAC: FUTURE
- Power Washing: FUTURE

See `ventures/pipeline.md` for all active ventures and their stages.
