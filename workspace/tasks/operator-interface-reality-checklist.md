# Operator Interface Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
The frontend/operator interface must be a real command center, not a static dashboard. Every visible card or module must open into a working workflow with real inputs, state, data, and auditability.

## Required Screens / Workflows

- Real command-center homepage
- Business units / Divisions view
  - Examples: Capital Upfitters, Upfit Portal, One Hour Hitch, Patriot Liner, New Ventures
- Agent workspace for each division
- Mission / project creation screen
- Ability to assign agents to missions
- Human approval center
- Lead inbox
- Quote draft review screen
- SEO task board
- Blog/content calendar
- Social media task queue
- Dealer / fleet / customer pipeline
- Activity feed showing what agents actually did
- Audit log with timestamps
- Settings panel for:
  - API keys
  - Integrations
  - Agents
  - Skills
  - Permissions

## Must Not Be

- Static dashboard with fake data
- Agent list that is only informational
- Pretty UI with no inputs
- Cards that do not open into workflows
- “Mission Control” with no mission execution

## Build Gate
Before any Mission Control frontend is considered valid, each module must answer:

1. What real object does this screen create, edit, route, approve, or audit?
2. Where is the backing data stored?
3. What agent or workflow can act on it?
4. What requires Ivan approval?
5. Where is the action logged?

If a screen cannot answer those five questions, it is decoration and must not ship.
