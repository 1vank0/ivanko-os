# Implementation Plan — Command Center Redesign

## File Structure

### Modify
- `src/pages/Dashboard.tsx` — full rewrite
- `src/lib/data.ts` — add `loadQueues()` loader

### No change
- All other pages stay as-is
- OSLayout stays as-is (sidebar + header remain)

## Tasks

### Task 1: Add queue loader + system endpoint
**File:** `src/lib/data.ts`
**Action:** Add `loadQueues()` and `loadSystem()` (already exists) and ensure `loadHealth()` is imported
**Detail:** 
```ts
export const loadQueues = () => api('/queues').then(r => r.queues || {});
```

### Task 2: Rewrite Dashboard.tsx
**File:** `src/pages/Dashboard.tsx`
**Action:** Full rewrite with 4 sections:
1. **Stats Grid** (3 cards) — engine, skills, queues
2. **Activity Feed** — timeline from audit actions
3. **Bottom row** — floors, agents, cron panels
4. **Auto-refresh** every 30s like other pages

Pull data from: `loadHealth()`, `loadSkills()`, `loadAgents()`, `loadQueues()`, `api('/pipeline/actions')`, `loadSystem()`

Style: inline styles like rest of app (maintains consistency). Dark terminal aesthetic with accent green `#00D4AA`.

### Task 3: Clean up Settings page
**File:** `src/pages/SettingsPage.tsx`
**Action:** Remove the Skill Forge list section (moved to its own /skills page) and the Agents list section (moved to /agents). Keep theme selector, system info, integration badges.

### Task 4: Verify build
**Action:** `npx tsc --noEmit && npx vite build` — zero errors
