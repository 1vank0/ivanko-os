# Load Balancing & Scaling Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
Load balancing and scaling are not urgent on day one, but the architecture must not block future growth. IVANKO OS must be able to scale workers, divisions, businesses, and eventually Upfit Portal as a multi-tenant SaaS without rewriting the app.

## Required Later

- Separate frontend from workers
- Queue-based agent execution
- Separate database read/write concerns if needed
- Background workers scalable independently
- Ability to add more divisions/businesses without rewriting the app
- Multi-tenant architecture for future SaaS version of Upfit Portal

## Architecture Gate
Before choosing backend/frontend infrastructure, deployment structure, or agent execution design, the system must answer:

1. Can frontend/web traffic scale separately from agent/background work?
2. Are agent jobs queued instead of blocking web requests?
3. Can background workers scale horizontally by queue, division, or workload type?
4. Can database reads and writes be separated later without redesigning the data model?
5. Can new divisions/business floors be added from configuration/database state instead of code rewrites?
6. Does the tenant model support future dealer/fleet SaaS accounts for Upfit Portal?
7. Are long-running missions resumable after worker failure or deploy restart?
8. Can mission/task state survive process crashes?
9. Are scaling limits visible through logs/metrics?
10. What part of the system becomes the bottleneck first?

If the architecture requires a rewrite to add businesses, scale workers, or support SaaS tenants, it is not acceptable.
