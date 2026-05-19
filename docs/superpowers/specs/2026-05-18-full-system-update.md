# IVANKO OS — Full System Update

## Diagnosis
The UI has 12 pages all with duplicated theme tokens, inconsistent styling patterns, and 3 stub pages (Agents, Audit, Pipeline) that are functional but thin. The dashboard was already rebuilt. The rest needs to catch up.

## What Changed Already
- `Dashboard.tsx` — rebuilt with hierarchy, activity feed, compact panels

## What Needs Work

### 1. Theme Token Extraction (cross-cutting)
**Problem:** 12 copies of `const T = { dark: {...}, light: {...} }` across every page.
**Fix:** Extract shared theme tokens into `src/context/ThemeContext.tsx`. Export `useThemeTokens()` that returns the C object for the current theme. Also add the new dashboard tokens (accent, accentDim, green, red, orange, blue, bg) so all pages can use them.

### 2. Agents Page (rebuild)
**Current:** 38 lines, functional but thin — agent cards with name/status/task.
**Upgrade:** Add agent detail panel (on click), show skill assignments per agent, color-code by status, filter by floor. Use the same compact card style as the dashboard.

### 3. Audit Page (rebuild)
**Current:** 28 lines, basic table with time/actor/action/entity.
**Upgrade:** Add date grouping, filter by actor, search bar, click-to-expand details. Same timeline visual style as dashboard feed but full-page.

### 4. Pipeline Page (rebuild)
**Current:** 50 lines, basic stats cards + pipeline stages.
**Upgrade:** Add the full pipeline funnel visualization (leads → jobs → revenue), workflow run history table, agent throughput stats. Make it look like an actual pipeline view.

### 5. Settings Page (cleanup)
**Current:** 111 lines, has Skill Forge section and Agents section that are now on their own pages.
**Fix:** Remove those duplicate sections. Keep: theme toggle, system info, integration badges, danger zone.

### 6. OSLayout / App.tsx
**Current:** Fine functionally. But the sidebar header color and theme token should use the centralized tokens.

## Files to Modify
```
src/context/ThemeContext.tsx    — add shared theme tokens + useThemeTokens hook
src/pages/AgentsPage.tsx       — rebuild with detail, skills, floor filter
src/pages/AuditPage.tsx        — rebuild with search, filters, grouping
src/pages/PipelinePage.tsx     — rebuild with funnel + workflow history
src/pages/SettingsPage.tsx     — reduce to theme + system info only
src/components/OSLayout.tsx    — use shared tokens
```

## Order of Operations
1. Centralize theme tokens → ThemeContext
2. Rebuild Agents page
3. Rebuild Audit page
4. Rebuild Pipeline page
5. Clean up Settings page
6. Final test
