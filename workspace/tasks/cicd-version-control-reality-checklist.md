# CI/CD & Version Control Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
Every change to IVANKO OS must be trackable, reviewable, testable, and reversible. No invisible edits. No untracked production changes. No agent behavior changes without version history.

## Required

- GitHub repo organized properly
- Main branch protected
- Dev branch
- Pull request workflow
- Automated type checks
- Automated linting
- Automated build check
- Automated test check
- Database migration tracking
- Deployment logs
- Versioned agent prompts
- Versioned skill definitions
- Versioned system blueprints

## Build Gate
Before IVANKO OS is treated as production-grade, the repo and deployment workflow must answer:

1. Where is the canonical GitHub repo?
2. Is `main` protected from direct pushes?
3. Is there a `dev` branch for integration work?
4. What checks are required before merge?
5. Are typecheck, lint, build, and tests automated?
6. How are database migrations created, reviewed, applied, and rolled back?
7. Where are deployment logs stored?
8. Are agent prompts versioned?
9. Are skill definitions versioned?
10. Are system blueprints versioned?
11. Can any production change be traced to a commit, PR, deployment, and audit event?

If a change cannot be traced, reviewed, tested, and rolled back, it does not belong in production Mission Control.
