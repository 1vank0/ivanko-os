# Backend API Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
The backend is the brain behind the operator interface. Every frontend workflow must connect to real backend logic, durable state, permissions, approval flow, notifications, and audit/event logging.

## Core Backend Modules

- User management
- Business / division management
- Agent registry
- Skill registry
- Mission engine
- Task engine
- Approval engine
- Lead intake engine
- Quote drafting engine
- SEO engine
- Content engine
- Social posting engine
- Rebate / referral engine
- Notification engine
- Audit / event logging engine

## Required API Endpoints

- Create division
- Create mission
- Assign agent to mission
- Create task
- Update task status
- Submit lead
- Normalize lead
- Generate quote draft
- Send quote for approval
- Approve / edit / reject quote
- Create SEO audit
- Generate blog plan
- Generate social post
- Schedule content
- Log agent action
- Retrieve mission history
- Retrieve approval queue

## Build Gate
Before any API/backend module is considered valid, it must answer:

1. What business object does this endpoint create, mutate, retrieve, route, approve, or log?
2. What permissions are required?
3. Does the action require Ivan approval?
4. What state transition is allowed?
5. Where is the audit/event log written?
6. What frontend workflow consumes it?
7. What agent or engine can trigger it?
8. What happens on failure?

If an endpoint cannot answer those questions, it is not part of Mission Control — it is scaffolding.
