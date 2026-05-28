# Error Tracking & Logs Reality Checklist

Captured: 2026-05-24
Source: Ivan
Skill applied: logging-observability

## Principle
This is where most “AI OS” projects fail: no visibility. IVANKO OS must make every frontend error, backend failure, webhook event, agent action, retry, and generated output traceable. The operator must be able to answer: “What happened, why did it happen, what did the agent see, and what should happen next?”

## Required

- Frontend error tracking
- Backend error tracking
- Agent action logs
- API request logs
- Webhook logs
- Quote generation logs
- SEO generation logs
- Social posting logs
- Failed task queue
- Retry history
- “Why did agent do this?” explanation log
- Admin dashboard for failed jobs

## Observability Requirements

- Structured JSON logs only — no unstructured production logs
- Every log includes:
  - timestamp
  - level
  - service/module
  - message
  - trace_id
  - request_id or mission_id when applicable
  - actor: user_id / agent_id / system
  - division_id / organization_id when applicable
  - entity_type and entity_id when applicable
- Correlate logs across:
  - Frontend action
  - API request
  - Agent run
  - External API/webhook
  - Approval item
  - Audit event
- Scrub secrets, API keys, PII where required
- FATAL errors trigger alerts
- Repeated recoverable failures trigger lockout/escalation

## Build Gate
Before any workflow is production-enabled, it must answer:

1. What logs are written when the workflow starts, succeeds, fails, retries, or is cancelled?
2. What trace/request/mission ID connects the UI action to backend work and agent execution?
3. Where is the agent reasoning/explanation stored for “Why did agent do this?”
4. Where is retry history stored?
5. Where do failed jobs appear for admin review?
6. What user, agent, organization, division, mission, task, and entity IDs are attached to the log?
7. What sensitive values are scrubbed before logging?
8. What errors notify Ivan/admin immediately?
9. What errors are queued for daily review?
10. Can the failed job be retried, edited, rejected, or escalated from the admin dashboard?
11. Can a quote/blog/SEO/social output be traced back to the inputs, prompt version, model, tools, and agent that generated it?

If the system cannot explain what happened and why, the feature does not ship.
