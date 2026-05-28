# IVANKO OS Local Service Runbook

Status: Step 15 — local deployment/runbook foundation
Scope: local Mac mini / developer workstation. This is **not** public internet production hosting.

## What runs locally

| Service | Default URL | Command | Notes |
|---|---|---|---|
| API | `http://127.0.0.1:18891` | `node apps/api/src/server.mjs` | SQLite-backed API. `/health` is public. `/api/*` requires auth except bootstrap/login. |
| Web UI | `http://127.0.0.1:18892` | `python3 -m http.server ...` | Static operator UI under `apps/web`. |
| Database | `data/ivanko-os.sqlite` | `scripts/init-dev-db.sh` | Local SQLite database initialized from `db/migrations/0001_phase1_foundation.sql`. |

## Prerequisites

From `workspace/`:

```bash
node --version   # expected >= 26
sqlite3 --version
python3 --version
curl --version
```

No external npm dependencies are required for the current local foundation.

## Start local services

```bash
cd ~/ivanko-os/workspace
npm run local:start
```

Equivalent direct command:

```bash
bash scripts/local-services.sh start
```

The startup flow:

1. Creates `data/`, `data/run/`, and `logs/` if missing.
2. Initializes/updates the SQLite database by applying the migration.
3. Starts the API bound to `127.0.0.1:18891`.
4. Waits for `GET /health` to pass.
5. Starts the static web UI bound to `127.0.0.1:18892`.
6. Prints service status, pid files, database path, and log paths.

## Check status

```bash
npm run local:status
```

Expected healthy output:

```text
API: healthy (http://127.0.0.1:18891/health)
Web: healthy (http://127.0.0.1:18892)
Database: .../data/ivanko-os.sqlite
Logs: .../logs/api.log, .../logs/web.log
```

Manual checks:

```bash
curl -fsS http://127.0.0.1:18891/health
curl -fsS http://127.0.0.1:18892 >/dev/null
```

## Stop local services

```bash
npm run local:stop
```

This stops only services started by `scripts/local-services.sh` using pid files under `data/run/`.

## Restart local services

```bash
npm run local:restart
```

## First operator boot

After services are running:

1. Open `http://127.0.0.1:18892`.
2. Bootstrap/login with Ivan's owner account through the UI or API.
3. Use the default operating structure bootstrap if needed.
4. Keep all outbound comms, quotes, financial changes, destructive actions, and budget overrides routed through Approval Center.

## Environment overrides

Use these only when needed:

```bash
IVANKO_DB_PATH=/absolute/path/ivanko-os.sqlite npm run local:start
API_HOST=127.0.0.1 PORT=18891 npm run local:start
WEB_HOST=127.0.0.1 WEB_PORT=18892 npm run local:start
```

Default binding is local-only. Do **not** bind to `0.0.0.0` unless the machine is behind a trusted VPN/firewall and Ivan explicitly approves.

## Logs and pid files

| File | Purpose |
|---|---|
| `logs/api.log` | API stdout/stderr |
| `logs/web.log` | static web server stdout/stderr |
| `data/run/api.pid` | managed API pid |
| `data/run/web.pid` | managed web pid |

If startup fails, inspect:

```bash
tail -80 logs/api.log
tail -80 logs/web.log
```

## Security guardrails

- Local services bind to `127.0.0.1` by default.
- Keep dashboard access local or behind Tailscale/VPN.
- Do not expose the raw dashboard publicly.
- Do not store provider API keys in the web UI or repository.
- Bearer auth protects `/api/*` routes except bootstrap/login.
- Consequential outputs remain draft-only and approval-gated.
- SQLite local mode is acceptable for this phase; production dealer/fleet/customer access requires Postgres/Supabase + RLS before launch.

## Troubleshooting

| Symptom | Check | Correction |
|---|---|---|
| API unhealthy | `tail -80 logs/api.log` | Fix syntax/env/DB issue, then `npm run local:restart`. |
| Web UI unavailable | `tail -80 logs/web.log` | Confirm Python 3 exists and port `18892` is free. |
| Port already in use | `npm run local:status` | Stop the conflicting process or override `PORT`/`WEB_PORT`. |
| Login fails | Confirm owner bootstrap exists | Re-bootstrap only if this is a fresh local DB. |
| Database missing tables | `npm run db:init && npm run check` | Reapply migration to the selected `IVANKO_DB_PATH`. |

## Verification gate before saying “live”

Run:

```bash
npm run check
npm test
npm run local:start
npm run local:status
npm run local:stop
```

Minimum passing evidence:

- migration loads
- `node --check` passes for API/web scripts
- test suite passes
- API `/health` returns healthy
- web UI responds locally
- services stop cleanly
