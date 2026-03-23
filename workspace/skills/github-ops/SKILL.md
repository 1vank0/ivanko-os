---
name: github-ops
description: Manage GitHub repositories, issues, PRs, commits, and code for Ivan's projects. Uses the connected GitHub MCP connector.
---

# GitHub Ops — IVANKO OS Code & Repository Management

## Purpose
Handle all GitHub activity for Ivan's projects. Monitor repos, triage issues, manage PRs, and keep code organized. The GitHub MCP connector is already connected.

## Available GitHub Operations

### Repository Monitoring
- List all repos and their recent activity
- Check for open issues (especially those assigned to Ivan or labeled urgent)
- Check for open PRs awaiting review
- Track commit activity and flag repos with no recent commits

### Issue Management
When Ivan says "create issue", "log a bug", "track this":
1. Identify the target repo
2. Create a well-formatted issue with: title, description, steps to reproduce (if bug), labels, assignee
3. Confirm creation and provide issue URL

### PR Review Support
When Ivan says "review PR" or "what's the PR status":
1. List open PRs across all repos
2. For each: title, author, age, review status, conflicts
3. Summarize changes in plain English
4. Flag any PRs that are blocking deployment

### Commit & Push Operations
When Ivan says "commit this", "save my changes":
1. Stage changes
2. Write a clear commit message following: `[type]: brief description` (feat, fix, docs, chore)
3. Push to appropriate branch
4. Confirm

### Code Documentation
When Ivan says "document this" or "write a README":
1. Read the code/files
2. Generate clear documentation
3. Write to appropriate file
4. Commit with message `docs: update documentation`

## Repo Organization Convention
For Capital Upfitters projects:
- `main` — production/live code only
- `dev` — development work
- Feature branches: `feature/FEATURE-NAME`
- Fix branches: `fix/ISSUE-DESCRIPTION`

## Heartbeat Integration
Every 2 hours:
- Scan repos for new issues or PRs
- Flag anything with label: "urgent", "bug", "help wanted"
- Report in next heartbeat cycle

## GitHub Token
Uses the connected `github_mcp_direct` connector — no manual token required.
