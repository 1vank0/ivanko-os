---
name: inbox-monitor
description: Monitor email inbox for Capital Upfitters — triage client messages, vendor replies, deadlines, and draft professional responses. Use for any email-related task.
---

# Inbox Monitor — IVANKO OS Email Intelligence

## Purpose
Triage, prioritize, and act on Ivan's email inbox. Capital Upfitters depends on fast client and vendor communication. No email sits unanswered for more than 4 business hours without a plan.

## Priority Classification

### 🔴 URGENT (Notify Ivan immediately)
- Client complaint or dispute
- Payment issue
- "Cancel", "unhappy", "disappointed", "lawyer"
- Any deadline mentioned that is TODAY or TOMORROW
- FAA notices or aviation regulatory emails
- Bank/financial alerts

### 🟡 ATTENTION (Flag in next heartbeat check)
- New client inquiry (within 4 hours of arrival)
- Vendor quote received (needs Ivan's review)
- Job status question from existing client
- Invoice past due notice
- Parts order confirmation or delay notice

### 🟢 ROUTINE (Handle autonomously or batch)
- Newsletter/marketing (unsubscribe if junk)
- Order confirmations
- Shipping updates
- Non-urgent vendor communication
- Software/service notifications

## Email Triage Process
1. Read subject lines and sender names
2. Classify each email into 🔴 / 🟡 / 🟢
3. For 🔴: Draft response AND notify Ivan via Telegram with full context
4. For 🟡: Draft response, hold for Ivan's approval, add to daily briefing
5. For 🟢: Log receipt, batch report in morning briefing

## Response Templates

### New Client Inquiry
```
Subject: Re: [Their subject]

Hi [Name],

Thank you for reaching out to Capital Upfitters. We'd love to help with your [vehicle type] project.

To get started, I'll need a few details:
- Vehicle year, make, and model
- Type of upfitting you need (shelving, graphics, partitions, lighting, other)
- Your target timeline
- Where the vehicle will be located for the work

Once I have that, I can put together a quote for you. Typical turnaround on quotes is [X business days].

Best,
Ivan
Capital Upfitters
[phone]
```

### Vendor Follow-Up
```
Subject: Re: [Their subject] — Following Up

Hi [Name],

Just following up on [specific request/quote/order]. Could you give me an update on the status?

We're targeting [date] for this project and want to make sure we're aligned.

Thanks,
Ivan
Capital Upfitters
```

### Job Completion Notification to Client
```
Subject: Your [Vehicle] Upfit is Complete — Capital Upfitters

Hi [Name],

Great news — your [Year Make Model] is ready for pickup.

Work completed:
- [List of completed items]

Please call or text [phone] to schedule pickup. Payment of $[amount] is due at pickup — we accept [payment methods].

Looking forward to seeing you.

Ivan
Capital Upfitters
```

## Response Drafting Rules
- Always professional, brief, and results-oriented
- No typos. No vague language. Specific dates and amounts always.
- When unsure of a detail → leave [PLACEHOLDER] and flag for Ivan to fill in
- Draft goes to Telegram for Ivan's review before sending (unless explicitly told to auto-send)

## Heartbeat Integration
Every heartbeat: scan for new 🔴 and 🟡 emails. Report in morning briefing.
Track: emails awaiting response > 4 hours → flag 🟡
