# Availability & Recovery Reality Checklist

Captured: 2026-05-24
Source: Ivan
Skill applied: openclaw-backup

## Principle
If IVANKO OS becomes the business brain, recovery is not optional. The system must survive data loss, bad deploys, broken agents, corrupted prompts, failed integrations, and operator emergencies. Ivan must be able to pause automation, export business data, restore from backup, and operate manually.

## Required

- Daily database backup
- File backup
- Prompt/config backup
- Agent skill backup
- Disaster recovery plan
- Ability to restore from backup
- Export all business data
- Manual override mode
- Emergency disable-agent button
- Maintenance mode

## Recovery Requirements

- Backups must cover:
  - Database
  - File/document storage
  - Agent prompts
  - System configs
  - Skill definitions
  - Integration settings, excluding exposed plaintext secrets where possible
  - Mission/task/approval/audit history
- Restore must be tested, not assumed
- Manual override mode must allow Ivan/admin to:
  - Pause agents
  - Edit task/mission/approval states
  - Move leads/quotes/jobs manually
  - Disable outbound actions
- Emergency disable-agent must stop:
  - Scheduled jobs
  - Background runs
  - External API calls
  - Email/social/webhook sends
- Maintenance mode must protect external users from broken or partial states

## Build Gate
Before IVANKO OS is treated as business-critical infrastructure, it must answer:

1. Where are daily database backups stored?
2. Where are file/document backups stored?
3. Where are prompt, config, skill, and blueprint backups stored?
4. What is the backup retention policy?
5. How is backup integrity verified?
6. When was the latest restore test completed?
7. What is the restore procedure and expected recovery time?
8. Can all business data be exported in a usable format?
9. Can Ivan/admin pause all agents immediately?
10. Can a single bad agent be disabled without shutting down the whole system?
11. Can outbound emails, quotes, posts, webhooks, and external API actions be globally disabled?
12. Can the app enter maintenance mode without corrupting active work?
13. What audit event is written for backup, restore, manual override, maintenance mode, and emergency disable actions?

If the system cannot be backed up, restored, paused, exported, and manually operated, it is not production-ready.
