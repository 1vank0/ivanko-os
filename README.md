# ⬡ IVANKO OS — v3

```
IVANKO OS
├── kernel/           Engine, server, quotes bot, startup scripts
│   ├── engine/       server.js (API backend, port 18790)
│   │   └── quotes-bot.js (Telegram notification bot)
│   ├── config/       Environment config
│   └── startup/      start.sh
├── floors/           Business units (isolated data per floor)
│   ├── capital-upfitters/  Leads, quotes, jobs, clients
│   ├── upfit-portal/       Dealer platform data
│   └── ventures/           Idea pipeline
├── agents/
│   ├── states/       Agent runtime states (JSON)
│   └── definitions/  Agent skill assignments
├── workflows/        Workflow definitions + pipeline engine
├── approvals/        Approval queue (pending, decided)
│   └── tasks/        Task management
├── memory/           Daily logs, briefings, long-term memory
│   ├── daily/
│   ├── briefings/
│   └── research/
├── integrations/     Telegram, GitHub, email connectors
├── automations/      Cron jobs, scheduled scripts
├── audit/            Event logs, error logs, agent runs
│   ├── events/       Daily audit files
│   ├── errors/       Error logs
│   └── agent-runs/   Run transcripts
├── ai/               AI models, prompts, skill library
│   ├── models/       Model configs
│   ├── prompts/      Prompt templates
│   └── skills/       126 skill definitions
├── ui/               React dashboard (localhost:5173)
│   └── src/          Components, pages, data layer
├── database/         SQLite database + migrations
│   ├── data/         pipeline.db
│   ├── migrations/   Schema migrations
│   └── seeds/        Seed data
└── infrastructure/   OpenClaw config, identity, operating docs
    └── openclaw/     gateway config
```

## Quick Start
```bash
source ~/ivanko-os/kernel/engine/.env && bash ~/ivanko-os/kernel/startup/start.sh
```
