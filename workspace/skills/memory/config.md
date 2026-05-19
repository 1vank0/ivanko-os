# Memory Configuration — IVANKO OS

## Base Directory
~/ivanko-os/memory/

## Categories
- operational/ — Jobs, quotes, customers, workflow history
- agent/ — Agent learnings, decisions, preferences, patterns
- knowledge/ — SOPs, pricing, service rules, docs, playbooks, training

## Sync Sources
- Pipeline DB (kernel/data/pipeline.db) → operational memory
- Agent state files (agents/states/) → agent memory
- Pricebook, workflow definitions, docs → knowledge memory

## Search
Each category has its own INDEX.md. Full-text search within each category.
