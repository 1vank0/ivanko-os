---
name: estimate-builder
description: Build draft estimates and quote line items for vehicle upfit work. Use when Ivan asks for an estimate, quote, price, line items, labor/parts assumptions, or to convert a qualified lead into a quote draft.
---

# Estimate Builder

## Mission
Create draft-only quotes with transparent assumptions, margin visibility, and Approval Center routing.

## Workflow
1. Confirm lead/customer, vehicle, requested services, and division.
2. Build line items: part/material description, quantity, unit price, labor hours, labor rate, subtotal.
3. Apply known pricing rules only; if pricebook/vendor data is missing, state assumptions.
4. Calculate subtotal, tax if known, total, margin %, margin dollars when cost basis exists.
5. Add upsells only when relevant and labeled as suggestions.
6. Send every quote to Approval Center before client-facing use.

## Output
Quote draft with line items, assumptions, margin notes, missing data, confidence, and approval status.

## Guardrails
- Draft only; never send a quote.
- Never invent vendor prices or rebates.
- Flag low margin or high uncertainty.
