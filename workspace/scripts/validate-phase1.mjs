import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = process.cwd();
const migration = readFileSync(join(root, 'db/migrations/0001_phase1_foundation.sql'), 'utf8');
const server = readFileSync(join(root, 'apps/api/src/server.mjs'), 'utf8');
const webHtml = readFileSync(join(root, 'apps/web/index.html'), 'utf8');
const webJs = readFileSync(join(root, 'apps/web/app.js'), 'utf8');
const packageJson = readFileSync(join(root, 'package.json'), 'utf8');
const localServices = readFileSync(join(root, 'scripts/local-services.sh'), 'utf8');
const launchdInstaller = readFileSync(join(root, 'scripts/install-launchd-service.sh'), 'utf8');
const healthCheck = readFileSync(join(root, 'scripts/health-check.sh'), 'utf8');
const backupScript = readFileSync(join(root, 'scripts/backup-sqlite.sh'), 'utf8');
const rotateLogs = readFileSync(join(root, 'scripts/rotate-logs.sh'), 'utf8');
const localRunbook = readFileSync(join(root, 'docs/deployment/local-service-runbook.md'), 'utf8');
const persistentRunbook = readFileSync(join(root, 'docs/deployment/persistent-local-service-runbook.md'), 'utf8');

const requiredTables = [
  'users','organizations','divisions','workspaces','command_centers','agents','skills','skill_library_entries','agent_skills','agent_workspace_access','command_center_agents','missions','mission_profiles','mission_agent_assignments','mission_messages','mission_tasks','mission_execution_runs','mission_execution_steps','approvals','approval_action_details','approval_events','leads','customers','vehicles','quotes','quote_items','jobs','services','pricebook_items','content_calendar','blog_posts','seo_pages','social_posts','integrations','api_keys','agent_logs','agent_build_profiles','agent_build_steps','agent_build_step_events','agent_sessions','agent_messages','agent_memory_items','memories','agent_tool_registry','agent_tool_calls','tool_outputs','agent_model_usage','budget_guardrails','budget_events','agent_reflections','workspace_reflections','open_loops','command_center_checks','scheduled_operations','scheduled_operation_runs','system_events','notifications','files_documents','rebate_programs','rebate_transactions','version_history'
];

const requiredEndpoints = [
  '/api/auth/bootstrap-owner','/api/auth/login','/api/bootstrap/default-operating-structure','/api/divisions','/api/workspaces','/api/command-centers','/api/agents','/api/skills','/api/skills/auto-draft','/api/tools','/api/tool-outputs','/api/memories','/api/memory-browser','/api/reflections','/api/reflections/run','/api/open-loops','/api/schedules','/api/scheduler/tick','/api/schedule-runs','/api/budgets','/api/budgets/usage','/api/budget-events','/api/agent-builder/profiles','/api/agent-builder/steps','/api/command-center','/api/readiness','/api/readiness/run','/api/activity-feed','/api/tool-calls','/api/agent-ops/sessions','/api/agent-ops/memory','/api/agent-ops/tool-calls','/api/agent-ops/model-usage','/api/mission-execution-runs',"parts[1] === 'mission-execution-steps'","parts[3] === 'plan'","parts[3] === 'execution-runs'",'/api/missions','/api/missions/from-goal',"parts[3] === 'messages'",'/api/tasks','/api/leads','/api/quotes','/api/quotes/drafts','/api/approvals','/api/approvals/action','/api/approval-events','/api/seo/pages','/api/content/blog-plan','/api/content/blog-posts','/api/content/social-posts','/api/agent-actions/log','/api/activity',
  "parts[3] === 'agents'", "parts[3] === 'status'", "parts[3] === 'normalize'", "parts[3] === 'approval'", "parts[3] === 'decision'", "parts[3] === 'history'"
];

const requiredUiFragments = ['Command', 'Agent Command Center', 'Divisions', 'Missions', 'Tasks', 'Agent Manual', 'Workspace', 'Quotes', 'Growth', 'Approvals', 'Leads', 'Activity', 'data-action="run-command-center-check"', 'data-action="create-division"', 'data-action="create-mission"', 'data-action="create-task"', 'data-action="load-mission-workspace"', 'data-action="assign-agent-to-mission"', 'data-action="create-quote-draft"', 'data-action="send-selected-quote-approval"', 'data-action="decide-approval"', 'data-action="submit-lead"', 'data-action="create-seo-page"', 'data-action="create-blog-plan"', 'data-action="create-social-post"', 'data-action="save-agent-build-profile"', 'data-action="seed-agent-build-steps"'];
const requiredUiApiCalls = ['/api/divisions', '/api/missions', '/api/agents', '/api/agent-builder/profiles', '/api/agent-builder/steps', '/api/command-center', '/api/tasks', '/api/leads', '/api/quotes', '/api/approvals', '/api/seo/pages', '/api/content/blog-posts', '/api/content/social-posts', '/api/activity'];

const missingTables = requiredTables.filter((table) => !new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`, 'i').test(migration));
const missingEndpoints = requiredEndpoints.filter((endpoint) => !server.includes(endpoint));
const missingUiFragments = requiredUiFragments.filter((fragment) => !`${webHtml}\n${webJs}`.includes(fragment));
const missingUiApiCalls = requiredUiApiCalls.filter((fragment) => !webJs.includes(fragment));
const requiredLocalServiceFragments = ['start)', 'stop)', 'status)', 'restart)', '/health', 'apps/api/src/server.mjs', 'python3 -m http.server', 'RUN_DIR', 'api.log'];
const requiredRunbookFragments = ['npm run local:start', 'npm run local:status', 'npm run local:stop', '127.0.0.1:18891', '127.0.0.1:18892', 'Verification gate before saying “live”'];
const requiredPersistentFragments = ['LaunchAgents', 'RunAtLoad', 'KeepAlive', 'ai.ivanko.os.api', 'ai.ivanko.os.web', 'plutil -lint'];
const requiredHealthFragments = ['/health', 'sqlite3', 'logs writable'];
const requiredBackupFragments = ['.backup', 'sha256', 'IVANKO_BACKUP_KEEP'];
const requiredRotateFragments = ['IVANKO_LOG_MAX_BYTES', 'api.log', 'web.log'];
const requiredPersistentRunbookFragments = ['npm run service:install', 'npm run service:install:load', 'npm run health', 'npm run backup:db', 'Recovery flow', 'Verification gate'];
const requiredPackageScripts = ['local:start', 'local:stop', 'local:status', 'local:restart', 'health', 'backup:db', 'logs:rotate', 'service:install', 'service:install:load', 'service:uninstall', 'service:status'];
const missingLocalServiceFragments = requiredLocalServiceFragments.filter((fragment) => !localServices.includes(fragment));
const missingPersistentFragments = requiredPersistentFragments.filter((fragment) => !launchdInstaller.includes(fragment));
const missingHealthFragments = requiredHealthFragments.filter((fragment) => !healthCheck.includes(fragment));
const missingBackupFragments = requiredBackupFragments.filter((fragment) => !backupScript.includes(fragment));
const missingRotateFragments = requiredRotateFragments.filter((fragment) => !rotateLogs.includes(fragment));
const missingRunbookFragments = requiredRunbookFragments.filter((fragment) => !localRunbook.includes(fragment));
const missingPersistentRunbookFragments = requiredPersistentRunbookFragments.filter((fragment) => !persistentRunbook.includes(fragment));
const missingPackageScripts = requiredPackageScripts.filter((fragment) => !packageJson.includes(`"${fragment}"`));

if (!existsSync(join(root, 'package.json'))) throw new Error('Missing package.json');
if (missingTables.length) throw new Error(`Missing tables: ${missingTables.join(', ')}`);
if (missingEndpoints.length) throw new Error(`Missing endpoint handlers/fragments: ${missingEndpoints.join(', ')}`);
if (missingUiFragments.length) throw new Error(`Missing UI fragments: ${missingUiFragments.join(', ')}`);
if (missingUiApiCalls.length) throw new Error(`Missing UI API calls: ${missingUiApiCalls.join(', ')}`);
if (missingLocalServiceFragments.length) throw new Error(`Missing local service script fragments: ${missingLocalServiceFragments.join(', ')}`);
if (missingPersistentFragments.length) throw new Error(`Missing persistent service fragments: ${missingPersistentFragments.join(', ')}`);
if (missingHealthFragments.length) throw new Error(`Missing health check fragments: ${missingHealthFragments.join(', ')}`);
if (missingBackupFragments.length) throw new Error(`Missing backup script fragments: ${missingBackupFragments.join(', ')}`);
if (missingRotateFragments.length) throw new Error(`Missing log rotation fragments: ${missingRotateFragments.join(', ')}`);
if (missingRunbookFragments.length) throw new Error(`Missing local runbook fragments: ${missingRunbookFragments.join(', ')}`);
if (missingPersistentRunbookFragments.length) throw new Error(`Missing persistent runbook fragments: ${missingPersistentRunbookFragments.join(', ')}`);
if (missingPackageScripts.length) throw new Error(`Missing package scripts: ${missingPackageScripts.join(', ')}`);

execFileSync('bash', ['scripts/init-dev-db.sh'], { stdio: 'inherit', env: { ...process.env, IVANKO_DB_PATH: join(root, 'data/phase1-validation.sqlite') } });
const tableCount = execFileSync('sqlite3', [join(root, 'data/phase1-validation.sqlite'), "SELECT count(*) FROM sqlite_master WHERE type='table';"]).toString().trim();
if (Number(tableCount) < requiredTables.length) throw new Error(`Expected at least ${requiredTables.length} tables, got ${tableCount}`);

execFileSync('node', ['--check', 'apps/api/src/server.mjs'], { stdio: 'inherit' });
execFileSync('node', ['--check', 'apps/api/src/db.mjs'], { stdio: 'inherit' });
execFileSync('node', ['--check', 'apps/web/app.js'], { stdio: 'inherit' });
execFileSync('bash', ['-n', 'scripts/local-services.sh'], { stdio: 'inherit' });
execFileSync('bash', ['-n', 'scripts/install-launchd-service.sh'], { stdio: 'inherit' });
execFileSync('bash', ['-n', 'scripts/uninstall-launchd-service.sh'], { stdio: 'inherit' });
execFileSync('bash', ['-n', 'scripts/launchd-status.sh'], { stdio: 'inherit' });
execFileSync('bash', ['-n', 'scripts/health-check.sh'], { stdio: 'inherit' });
execFileSync('bash', ['-n', 'scripts/backup-sqlite.sh'], { stdio: 'inherit' });
execFileSync('bash', ['-n', 'scripts/rotate-logs.sh'], { stdio: 'inherit' });

console.log(JSON.stringify({ ok: true, requiredTables: requiredTables.length, sqliteTables: Number(tableCount), endpointFragments: requiredEndpoints.length, uiFragments: requiredUiFragments.length, localServiceFragments: requiredLocalServiceFragments.length, persistentServiceFragments: requiredPersistentFragments.length, runbookFragments: requiredRunbookFragments.length, persistentRunbookFragments: requiredPersistentRunbookFragments.length }));
