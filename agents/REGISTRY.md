# Agent Registry — IVANKO OS v3

## Executive
| Agent | Role | Model | Approval | Status |
|-------|------|-------|----------|--------|
| Ivan | CEO / Owner | Human | Tier 5 | 🟢 |
| Rick | COO | DeepSeek V4 Flash | Tier 4 | 🟢 |

## Operations
| Agent | Role | Model | Approval | Status |
|-------|------|-------|----------|--------|
| Alex | Operations Director | Claude Sonnet | Tier 4 | 🟢 |
| Jeff | Pipeline Operations | DeepSeek V4 Flash | Tier 3 | 🟢 |

## Marketing
| Agent | Role | Model | Approval | Status |
|-------|------|-------|----------|--------|
| Gary | Content & Attention Director | Claude Sonnet | Tier 2 | ⚫ |
| Ray | SEO & Growth Engineer | DeepSeek V4 Flash | Tier 2 | ⚫ |

## Quoting
| Agent | Role | Model | Approval | Status |
|-------|------|-------|----------|--------|
| Intake Agent | Lead Intake & Normalization | DeepSeek V4 Flash | Tier 1 | 🟢 |
| Estimator Agent | Quote Generation & Pricing | DeepSeek V4 Flash | Tier 2 | 🟢 |
| Rebate Analyst | Rebate Matching & Margin | DeepSeek V4 Flash | Tier 3 | ⚫ |

## Support
| Agent | Role | Model | Approval | Status |
|-------|------|-------|----------|--------|
| Inbox Monitor | Email Triage & Client Comms | Claude Sonnet | Tier 2 | ⚫ |
| Fleet Tracker | Vehicle & Job Status | DeepSeek V4 Flash | Tier 2 | ⚫ |

## Infrastructure
| Agent | Role | Model | Approval | Status |
|-------|------|-------|----------|--------|
| Heartbeat Monitor | System Health & Uptime | DeepSeek V4 Flash | Tier 1 | 🟢 |
| Workflow Engine | Workflow Execution | DeepSeek V4 Flash | Tier 1 | 🟢 |
| Quotes Bot | Telegram Notification | API | Tier 1 | 🟢 |

---

## Agent Schema

```json
{
  "id": "unique-agent-id",
  "name": "Display Name",
  "role": "Functional Role",
  "department": "executive|operations|marketing|quoting|support|analytics|infrastructure",
  "model": "model-provider/model-name",
  "approval_level": 1-5,
  "permissions": ["resource:action", ...],
  "tools": ["tool_name", ...],
  "memory": ["memory_store", ...],
  "workflow_access": ["workflow_slug", ...],
  "success_metrics": ["metric_name", ...],
  "fallback_behavior": "fallback_chain",
  "status": "online|offline|error",
  "current_task": "Current activity description",
  "last_heartbeat": null
}
```
