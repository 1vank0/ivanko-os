# Database & Storage Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
No more hardcoded fake data. IVANKO OS needs a real schema with durable storage, auditability, search, file/document handling, version history, and backups.

## Required Database Tables

- users
- organizations
- divisions
- agents
- skills
- agent_skills
- missions
- mission_tasks
- approvals
- leads
- customers
- vehicles
- quotes
- quote_items
- jobs
- services
- pricebook_items
- content_calendar
- blog_posts
- seo_pages
- social_posts
- integrations
- api_keys
- agent_logs
- system_events
- notifications
- files/documents
- rebate_programs
- rebate_transactions

## Storage Requirements

- File storage for:
  - Images
  - Invoices
  - Estimates
  - PDFs
  - SOPs
- Vector storage for:
  - Knowledge base search
  - SOP search
- Version history for:
  - Prompts
  - Quotes
  - Blog drafts
  - Mission outputs
- Backup strategy

## Build Gate
Before Mission Control uses any data in UI or backend logic, it must answer:

1. What table or storage bucket owns this data?
2. Is this real data, generated draft data, or imported data?
3. What entity does it belong to: user, organization, division, mission, lead, quote, job, content item, etc.?
4. What permissions protect it?
5. Is version history required?
6. Is it searchable by keyword, vector search, or both?
7. What audit/event record is created when it changes?
8. What is the backup/restore path?

If data is hardcoded, fake, or not attached to a durable schema, it does not belong in production Mission Control.
