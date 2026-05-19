# Errors

Command failures and integration errors.

---

## [ERR-20260514-001] Cron job Telegram delivery failures

**Logged**: 2026-05-14T17:25:00Z
**Priority**: high
**Status**: pending
**Area**: infra

### Summary
3 cron jobs (jeff-pipeline-scan, gary-content-scan, ray-seo-scan) disabled after 8 consecutive delivery errors each.

### Error
```
"Error: Outbound not configured for channel: telegram"
```

### Context
- Jobs were configured with `sessionTarget: "main"` and `payload.kind: "systemEvent"`
- They woke the main session but the system event text tried to deliver to Telegram channel "866505622" which isn't configured for outbound
- Jobs are currently disabled to prevent error spam

### Suggested Fix
Re-enable jobs after confirming they only use `sessionTarget: "main"` with system events. The system event content will be visible in-session when Ivan is active. For standalone Telegram pushes, switch to isolated agent-turn jobs with delivery announce.

### Metadata
- Reproducible: yes
- Related Files: HEARTBEAT.md
