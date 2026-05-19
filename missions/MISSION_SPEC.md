# Mission System — IVANKO OS

## What is a Mission?

A Mission is a goal-driven operation that uses agents, workflows, and approvals to achieve a specific outcome. Missions are the bridge between strategy and execution.

```
Mission = Goal + Agents + Workflows + Approvals + Status Tracking
```

## Mission Schema

Each mission has a JSON definition file (e.g., `seo-operations/mission.json`):

| Field | Description | Example |
|-------|-------------|---------|
| id | Unique ID | `mission-seo-001` |
| name | Display name | `SEO Operations` |
| goal | What we're trying to achieve | `Achieve top-10 ranking for 20 target keywords` |
| division | Which division this serves | `capital-upfitters` |
| status | Current state | `active`, `paused`, `completed`, `archived` |
| assigned_agents | Agents working this mission | `["ray", "gary"]` |
| workflows | Workflows this mission triggers | `["seo-scanner", "content-pipeline"]` |
| metrics | KPIs measuring success | `{ "keywords_ranked": 0, "pages_indexed": 0, "organic_traffic": 0 }` |
| target_metrics | Target values | `{ "keywords_ranked": 20, "pages_indexed": 50 }` |
| start_date | When started | `2026-05-19` |
| target_date | Deadline | `2026-07-01` |
| approvals | Required approvals | `["content-approval", "budget-approval"]` |
| audit_trail | History of changes | `[{ timestamp, action, by }]` |

## Mission Lifecycle

```
Draft → Active → Paused → Active → Completed
  ↓        ↓          ↓         ↓
Review   Running   Blocked    Archived
```

## Missions Reference

| Mission | Goal | Agents | Division |
|---------|------|--------|----------|
| SEO Operations | Increase organic search visibility | ray, gary | capital-upfitters |
| Social Media | Build brand presence and engagement | gary | capital-upfitters |
| Lead Generation | Generate qualified leads through all channels | alex, intake | capital-upfitters |
| Market Expansion | Enter new geographic or vertical markets | alex | upfit-portal |
| Fleet Outreach | Target fleet operators directly | intake, alex | capital-upfitters |
| New Venture Builder | Validate and launch new business ideas | rick | ventures |
| Competitor Intelligence | Track competitor positioning | ray, jeff | capital-upfitters |

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/missions | All missions |
| GET | /api/missions/:id | Single mission detail |
| POST | /api/missions/update | Update mission status or metrics |
