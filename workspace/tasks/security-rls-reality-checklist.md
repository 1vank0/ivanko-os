# Security & RLS Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
Security is critical once dealers, fleets, customers, and agents operate inside the same system. IVANKO OS must enforce strict tenant isolation, least-privilege access, encrypted secrets, verified webhooks, full auditability, and human approval for all consequential external actions.

## Required

- Row-level security
- Organization-level isolation
- Division-level isolation
- Dealer can only see dealer data
- Fleet customer can only see fleet data
- Agent can only access assigned mission data
- API keys encrypted
- Webhook signature verification
- Audit trail for all sensitive actions
- Human approval before sending:
  - Emails
  - Quotes
  - Posts
  - External API actions
- Admin-only access to system settings

## Build Gate
Before any user, dealer, fleet customer, agent, integration, or external API action is production-enabled, the system must answer:

1. What organization owns this record?
2. What division owns this record?
3. What role is requesting access?
4. What mission/task is the agent assigned to?
5. What RLS policy allows or denies this action?
6. Are API keys/secrets encrypted at rest?
7. Are outbound webhooks signed and inbound webhook signatures verified?
8. Does this action require Ivan/human approval?
9. Where is the sensitive action audit trail written?
10. Can an admin review who accessed or changed the data?
11. Is system settings access admin-only?

If tenant isolation, permission checks, or audit logging are missing, the feature does not ship.
