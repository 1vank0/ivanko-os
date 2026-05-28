# IVANKO OS Persistent Local Service Runbook

Status: Step 16 — persistent local deployment + health recovery flow
Scope: Mac mini / local workstation launchd service hardening. Default binding remains local-only.

## Goal

Step 15 made IVANKO OS manually bootable. Step 16 makes it recoverable and ready to run as a persistent local service.

This runbook covers:

- launchd plist generation
- optional service loading
- health checks
- SQLite backups
- log rotation
- recovery flow when services are down

## Commands

| Command | Purpose |
|---|---|
| `npm run service:install` | Write launchd plist files only; does **not** load/start services. |
| `npm run service:install:load` | Write and load launchd services for current macOS user. |
| `npm run service:status` | Show launchd status for API + web services. |
| `npm run service:uninstall` | Unload and remove launchd plists. |
| `npm run health` | Check API, web UI, DB readability, and log writability. |
| `npm run backup:db` | Snapshot SQLite DB to `backups/db/`. |
| `npm run logs:rotate` | Rotate oversized logs. |

## launchd services

The installer writes:

- `~/Library/LaunchAgents/ai.ivanko.os.api.plist`
- `~/Library/LaunchAgents/ai.ivanko.os.web.plist`

Defaults:

- API: `http://127.0.0.1:18891`
- Web: `http://127.0.0.1:18892`
- DB: `data/ivanko-os.sqlite`
- logs: `logs/launchd-api.log`, `logs/launchd-web.log`

The plists use:

- `RunAtLoad = true`
- `KeepAlive = true`
- local-only bind host by default

## Safe install flow

First write and validate plist files without loading:

```bash
cd ~/ivanko-os/workspace
npm run service:install
```

Review generated files if needed:

```bash
plutil -p ~/Library/LaunchAgents/ai.ivanko.os.api.plist
plutil -p ~/Library/LaunchAgents/ai.ivanko.os.web.plist
```

Then load only when Ivan wants persistent startup enabled:

```bash
npm run service:install:load
npm run service:status
npm run health
```

## Recovery flow

If IVANKO OS appears down:

1. Check launchd:

```bash
npm run service:status
```

2. Check local health:

```bash
npm run health
```

3. Inspect logs:

```bash
tail -80 logs/launchd-api.err.log
tail -80 logs/launchd-web.err.log
tail -80 logs/api.log
tail -80 logs/web.log
```

4. Refresh database migration:

```bash
npm run db:init
```

5. Reload persistent services:

```bash
npm run service:install:load
npm run health
```

6. If launchd is the problem, fall back to manual Step 15 startup:

```bash
npm run local:start
npm run local:status
```

## Backup flow

Run before risky migrations or after major implementation steps:

```bash
npm run backup:db
```

Backups are written to:

```text
backups/db/ivanko-os-YYYYMMDD-HHMMSS.sqlite
backups/db/ivanko-os-YYYYMMDD-HHMMSS.sqlite.sha256
```

Default retention keeps newest 20 SQLite backups. Override:

```bash
IVANKO_BACKUP_KEEP=50 npm run backup:db
```

## Log rotation

Default rotation threshold is 1 MB per log file, keeping 5 rotations:

```bash
npm run logs:rotate
```

Override:

```bash
IVANKO_LOG_MAX_BYTES=5242880 IVANKO_LOG_KEEP=10 npm run logs:rotate
```

## Security guardrails

- Keep `API_HOST=127.0.0.1` and `WEB_HOST=127.0.0.1` unless Ivan explicitly approves broader access.
- Prefer Tailscale/VPN over public binding.
- Do not expose SQLite, raw logs, or dashboard directly to the internet.
- Human approval remains mandatory for outbound comms, quotes, spend, destructive actions, and budget overrides.

## Verification gate

Before marking persistent deployment healthy:

```bash
npm run check
npm test
npm run service:install
npm run local:start
npm run health
npm run backup:db
npm run logs:rotate
npm run local:stop
```

Minimum evidence:

- launchd plists lint cleanly
- health check passes while local services are running
- DB backup file + checksum are created
- logs rotate script runs without error
- local services still stop cleanly
