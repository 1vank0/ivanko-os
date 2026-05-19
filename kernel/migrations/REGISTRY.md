# Migration Registry — IVANKO OS Database

| # | File | Description | Applied |
|---|------|-------------|---------|
| 001 | 001_core_structure.sql | Core tables: businesses, floors, departments, agents, skills, leads, customers, vehicles, quotes, jobs, workflows, workflow_runs, workflow_steps, approvals, audit_logs, memory_events | ✅ |
| 002 | 002_crm_entities.sql | CRM: dealer_accounts, fleet_accounts | ✅ |
| 003 | 003_portal_entities.sql | Portal: portal_requests | ✅ |
| 004 | 004_full_relational_schema.sql | Full relational v3: contacts, dealers, fleets, documents, rebates, messages, notifications, tasks. Soft deletes on customers, leads, quotes, jobs, vehicles. Active views. | ✅ Applied 2026-05-19 |

## Principles
- UUIDs for all primary keys
- Timestamps (created_at, updated_at) on all tables
- Status fields with CHECK constraints on all business entities
- Soft deletes (deleted_at) instead of destructive deletions
- Active views for common filtered access
- Foreign keys with REFERENCES where relational
- Indexes on frequently queried columns
- Event logs in audit_logs for schema migrations
