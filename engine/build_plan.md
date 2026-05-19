# Night Build — 2026-05-13 01:30 to 09:00 EDT

## Goal
Operational IVANKO OS engine with autonomous agents, real data, and improvement loops.

## Phase 1 — Agent Runtime Layer
- 4 agents running autonomously on cron triggers
- Ray + Gary get web search access (Firecrawl + web_search tool)
- Each agent writes events to the engine

## Phase 2 — Knowledge Database
- Domain knowledge per agent stored in ~/ivanko-os/knowledge/
- Agents read from knowledge base for context
- Agents write learnings back after each execution

## Phase 3 — Integration
- All agents wired to engine via events
- Steve 4C review on every component
- Vercel deploy with live data

## Phase 4 — Security & Polish
- Run vulnerability scanner on all new code
- Fix any issues before Ivan wakes
- Compile morning briefing

## Security Rule
- Every new skill file scanned before commit
- No hardcoded paths, no eval(), no dangerous shell patterns
- Permission creep checked against agent's tier
