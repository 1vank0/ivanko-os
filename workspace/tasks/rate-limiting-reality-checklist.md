# Rate Limiting Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
Agents can accidentally burn API money, spam systems, trigger bans, or loop on failures. IVANKO OS must enforce hard limits by user, agent, model, division, integration, and channel before agents are allowed to run autonomously.

## Required

- Per-user request limits
- Per-agent request limits
- Per-model spending limits
- Per-division budget limits
- API rate limit protection
- Webhook rate limits
- Social posting limits
- Email sending limits
- Retry limits
- Failure lockout if an agent repeats the same error

## Build Gate
Before any automated agent, API call, webhook, email sender, social poster, or model-powered workflow is production-enabled, the system must answer:

1. What user initiated or owns this action?
2. What agent is executing it?
3. What division budget does it spend against?
4. What model or external API cost can it incur?
5. What request limit applies per minute/hour/day?
6. What spend limit applies per run/day/month?
7. What retry policy applies?
8. What repeated-error pattern triggers lockout?
9. What happens when a rate limit is hit?
10. What notification/audit event is created when throttling or lockout occurs?
11. Who can override or reset the limit?

If a workflow can loop, spam, overspend, or retry indefinitely, it does not ship.
