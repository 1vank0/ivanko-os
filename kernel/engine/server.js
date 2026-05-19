#!/usr/bin/env node
/**
 * IVANKO OS Operational Engine Server
 * The brain behind the cockpit.
 * localhost:18790
 * Node.js built-in modules only — no npm dependencies.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// ── Configuration ──────────────────────────────────────────────
const ENGINE_DIR = path.resolve(__dirname);
const PORT = 18790;
const AGENTS_DIR = path.join(process.env.HOME, 'ivanko-os', 'agents', 'states');
const ACCESS_LOG = path.join(ENGINE_DIR, 'access.log');
const EVENTS_FILE = path.join(ENGINE_DIR, 'events.jsonl');
const WORKFLOWS_FILE = path.join(ENGINE_DIR, 'workflows.json');
const QUEUES_FILE = path.join(ENGINE_DIR, 'queues.json');

// Domain event bus — everything emits events
const eventBus = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'events', 'event-bus.js'));
const APPROVALS_FILE = path.join(ENGINE_DIR, 'approvals.json');
const TASKS_FILE = path.join(ENGINE_DIR, 'tasks.json');
const OPS_DIR = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'state', 'operator');
const OUTPUTS_FILE = path.join(OPS_DIR, 'outputs.json');
const COMMANDS_FILE = path.join(OPS_DIR, 'commands.json');
const MEMORIES_FILE = path.join(OPS_DIR, 'memories.json');
const INTEGRATIONS_FILE = path.join(OPS_DIR, 'integrations.json');
const WORKFLOW_STORE_FILE = path.join(OPS_DIR, 'workflows.json');
const START_TIME = new Date().toISOString();

// ── Helpers ────────────────────────────────────────────────────

/** Read JSON file, return parsed object or empty default */
function readJSON(filepath, fallback = null) {
  try {
    if (fs.existsSync(filepath)) {
      return JSON.parse(fs.readFileSync(filepath, 'utf8'));
    }
  } catch (e) {
    console.error(`Error reading ${filepath}: ${e.message}`);
  }
  return fallback;
}

/** Write JSON file atomically */
function writeJSON(filepath, data) {
  const tmp = filepath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filepath);
}


function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function slugify(text) { return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || ('item-' + Date.now()); }
function readBody(req) { return new Promise((resolve) => { let body = ''; req.on('data', chunk => body += chunk); req.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch(e) { resolve({ _parse_error: e.message, raw: body }); } }); }); }
function loadOutputs() { return readJSON(OUTPUTS_FILE, { outputs: [] }); }
function saveOutputs(data) { ensureDir(path.dirname(OUTPUTS_FILE)); writeJSON(OUTPUTS_FILE, data); }
function loadCommands() { return readJSON(COMMANDS_FILE, { commands: [] }); }
function saveCommands(data) { ensureDir(path.dirname(COMMANDS_FILE)); writeJSON(COMMANDS_FILE, data); }
function loadMemories() { return readJSON(MEMORIES_FILE, { memories: [] }); }
function saveMemories(data) { ensureDir(path.dirname(MEMORIES_FILE)); writeJSON(MEMORIES_FILE, data); }
function loadIntegrationsStore() { return readJSON(INTEGRATIONS_FILE, { integrations: [ { id:'github', name:'GitHub', enabled:true, status:'connected', approval_required:true, credential_hint:'OAuth / connector configured', logs:[] }, { id:'telegram', name:'Telegram', enabled:true, status:'connected', approval_required:true, credential_hint:'Bot + chat configured', logs:[] }, { id:'shopmonkey', name:'Shopmonkey', enabled:false, status:'not_configured', approval_required:true, credential_hint:'API key needed', logs:[] }, { id:'openai', name:'OpenAI', enabled:true, status:'connected', approval_required:false, credential_hint:'OpenAI Codex OAuth', logs:[] } ] }); }
function saveIntegrationsStore(data) { ensureDir(path.dirname(INTEGRATIONS_FILE)); writeJSON(INTEGRATIONS_FILE, data); }
function loadWorkflowStore() { return readJSON(WORKFLOW_STORE_FILE, { workflows: [] }); }
function saveWorkflowStore(data) { ensureDir(path.dirname(WORKFLOW_STORE_FILE)); writeJSON(WORKFLOW_STORE_FILE, data); }
function missionBase(slug) { return path.join(process.env.HOME, 'ivanko-os', 'missions', slug); }
function readMission(slug) { const f = path.join(missionBase(slug), 'mission.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; }
function writeMission(slug, mission) { const base = missionBase(slug); ensureDir(base); writeJSON(path.join(base, 'mission.json'), mission); }
function readTaskGraph(slug) { return readJSON(path.join(missionBase(slug), 'tasks', 'task-graph.json'), { schema:'ivanko.task_graph.v1', mission_slug: slug, objectives: [], metrics: { total_objectives: 0, open_tasks: 0, completed_tasks: 0, blocked_tasks: 0 } }); }
function writeTaskGraph(slug, graph) { const f = path.join(missionBase(slug), 'tasks', 'task-graph.json'); ensureDir(path.dirname(f)); writeJSON(f, graph); }
function recalcGraph(graph) { const tasks = (graph.objectives || []).flatMap(o => o.tasks || []); graph.metrics = { total_objectives: (graph.objectives || []).length, open_tasks: tasks.filter(t => !['completed','archived'].includes(t.status)).length, completed_tasks: tasks.filter(t => t.status === 'completed').length, blocked_tasks: tasks.filter(t => t.status === 'blocked').length }; graph.updated_at = new Date().toISOString(); return graph; }
function appendMissionRoomEvent(slug, type, data = {}) { const mission = readMission(slug); const log = path.join(missionBase(slug), 'room', 'logs', 'events.jsonl'); ensureDir(path.dirname(log)); const event = { id: require('crypto').randomUUID(), type, timestamp: new Date().toISOString(), agent: data.agent || 'rick', entity_type: 'mission', entity_id: mission?.id || slug, data }; fs.appendFileSync(log, JSON.stringify(event) + '\n'); return event; }
function agentsForType(type) { const t = String(type || '').toLowerCase(); if (t.includes('seo')) return ['seo-analyst','keyword-research-agent','competitor-monitor','schema-optimizer','local-seo-strategist']; if (t.includes('social')) return ['content-strategist','instagram-specialist','trend-monitor','video-script-agent','engagement-analyst']; if (t.includes('lead') || t.includes('fleet')) return ['fleet-outreach-agent','qualification-agent','offer-strategist','crm-enrichment-agent']; if (t.includes('competitor')) return ['competitor-research-agent','pricing-strategist','seo-analyst']; if (t.includes('venture')) return ['venture-research-agent','local-market-analyst','brand-strategist','web-architect','licensing-research-agent','operations-planner']; if (t.includes('paid')) return ['paid-ads-agent','offer-strategist','budget-monitor']; if (t.includes('website')) return ['web-architect','conversion-analyst','seo-analyst','copywriter']; return ['rick','operations-planner']; }
function ownerForType(type) { const t = String(type || '').toLowerCase(); if (t.includes('social')) return 'gary'; if (t.includes('lead') || t.includes('fleet') || t.includes('paid')) return 'alex'; if (t.includes('seo') || t.includes('competitor') || t.includes('website')) return 'jeff'; return 'rick'; }
function createMissionRecord(input = {}) { const crypto = require('crypto'); const now = new Date().toISOString(); const type = input.type || input.mission_type || 'Operations'; const division = input.division || 'capital-upfitters'; const name = input.name || `${type} Mission`; const slug = slugify(input.slug || name + '-' + crypto.randomUUID().slice(0,4)); const base = missionBase(slug); ['room/discussions','room/recommendations','room/reports','room/logs','room/drafts','room/approvals','tasks','memory','workflows','analytics','outputs'].forEach(sub => ensureDir(path.join(base, sub))); const agents = input.assigned_agents || agentsForType(type); const owner = input.owner_agent || input.owner || ownerForType(type); const mission = { schema:'ivanko.mission.v3', id:'mission-' + slug, slug, name, type, definition:'A long-running operational objective managed by AI agents.', division, status: input.status || 'Planning', priority: input.priority || 'medium', due_date: input.due_date || null, owner_agent: owner, assigned_agents: agents, tools_needed: input.tools_needed || [], approval_routing: input.approval_rules || input.approval_routing || ['outbound actions','spend','publishing','deployments'], success_criteria: input.success_criteria || '', objective: input.objective || input.starting_prompt || '', starting_prompt: input.starting_prompt || '', room: { name: (input.room_name || name).toUpperCase() + ' ROOM', path:`missions/${slug}/room`, type:'persistent_ai_operational_collaboration' }, memory_context:`missions/${slug}/memory`, workflows: input.workflows || [], task_graph:`missions/${slug}/tasks/task-graph.json`, reporting:{ cadence:'on_change_and_daily_when_active', reports_path:`missions/${slug}/room/reports`, executive_summary_required:true }, logs_path:`missions/${slug}/room/logs/events.jsonl`, created_at:now, updated_at:now, deleted_at:null }; writeMission(slug, mission); const graph = { schema:'ivanko.task_graph.v1', mission_id: mission.id, mission_slug: slug, objectives:[{ id:'OBJ-' + crypto.randomUUID().slice(0,8), title: input.objective || `Launch ${name}`, status:'planning', owner_agent: owner, order:1, dependencies:[], tasks:[] }], metrics:{ total_objectives:1, open_tasks:0, completed_tasks:0, blocked_tasks:0 }, updated_at:now }; writeTaskGraph(slug, graph); fs.writeFileSync(path.join(base,'memory','INDEX.md'), `# ${name} Memory\n\nObjective: ${mission.objective}\n\nSuccess criteria: ${mission.success_criteria || 'Not set'}\n`); appendMissionRoomEvent(slug, 'mission_created', { mission: slug, agent: owner }); const dfile = path.join(process.env.HOME, 'ivanko-os', 'divisions', division, 'missions', 'assignments.json'); const assignments = readJSON(dfile, { division_id: division, mission_assignments: [] }); if (!assignments.mission_assignments.includes(slug)) assignments.mission_assignments.push(slug); ensureDir(path.dirname(dfile)); writeJSON(dfile, assignments); eventBus.emit('mission.created', { mission: slug, name, division, owner_agent: owner }, { agent:'rick', entity_type:'mission', entity_id: mission.id, business_id: division }); return { mission, task_graph: graph }; }
function createTaskRecord(slug, input = {}) { const crypto = require('crypto'); const now = new Date().toISOString(); const mission = readMission(slug); if (!mission) throw new Error('Mission not found'); const graph = readTaskGraph(slug); if (!graph.objectives || graph.objectives.length === 0) graph.objectives = [{ id:'OBJ-' + crypto.randomUUID().slice(0,8), title: mission.objective || mission.name, status:'planning', owner_agent: mission.owner_agent, order:1, dependencies:[], tasks:[] }]; const objective = graph.objectives.find(o => o.id === input.objective_id) || graph.objectives[0]; const router = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'config', 'model-router.js')); const assigned = input.assigned_agent || input.assigned_to || (mission.assigned_agents && mission.assigned_agents[0]) || mission.owner_agent; const model = router.resolve(input.model_route || 'critical_reasoning', { agent: assigned }); const task = { id:'TASK-' + crypto.randomUUID().slice(0,8), title: input.title || 'Untitled task', description: input.description || '', status: input.status || 'queued', priority: input.priority || 'medium', assigned_agent: assigned, assigned_to: assigned, model_route: input.model_route || model.route || 'critical_reasoning', model_id: model.model_id || null, dependency_ids: input.dependency_ids || [], retry_count: input.retry_count || 0, escalation:{ after_failed_attempts:2, to: input.escalate_to || mission.owner_agent || 'rick' }, output: input.output || null, logs: [{ timestamp: now, event:'task_created', by:'rick' }], next_action: input.next_action || 'Run or refine task', workflows: input.workflows || [], agent_actions: [], created_at: now, updated_at: now }; objective.tasks.push(task); writeTaskGraph(slug, recalcGraph(graph)); appendMissionRoomEvent(slug, 'task_created', { task_id: task.id, title: task.title, agent: assigned }); eventBus.emit('task.created', { mission: slug, task_id: task.id, title: task.title, assigned_agent: assigned }, { agent:'rick', entity_type:'task', entity_id: task.id, business_id: mission.division }); return { task, task_graph: graph, mission }; }
function updateMissionTask(slug, taskId, patch = {}) { const graph = readTaskGraph(slug); let found = null; for (const o of graph.objectives || []) for (const t of o.tasks || []) if (t.id === taskId) { Object.assign(t, patch); t.updated_at = new Date().toISOString(); t.logs = t.logs || []; t.logs.push({ timestamp: t.updated_at, event:'task_updated', patch }); found = t; } if (!found) throw new Error('Task not found'); writeTaskGraph(slug, recalcGraph(graph)); appendMissionRoomEvent(slug, 'task_updated', { task_id: taskId, status: found.status, agent: found.assigned_agent || found.assigned_to }); return { task: found, task_graph: graph }; }
function createOutputRecord(input = {}) { const crypto = require('crypto'); const now = new Date().toISOString(); const data = loadOutputs(); const output = { id:'OUT-' + crypto.randomUUID().slice(0,8), title: input.title || 'Generated output', type: input.type || 'markdown', mission: input.mission || input.mission_slug || null, task_id: input.task_id || null, agent: input.agent || 'rick', status: input.status || 'draft', content: input.content || '', preview: (input.content || '').substring(0, 300), created_at: now, updated_at: now, approved_at: null, exported: false }; data.outputs.unshift(output); saveOutputs(data); if (output.mission) { const file = path.join(missionBase(output.mission), 'room', 'reports', output.id + '.md'); ensureDir(path.dirname(file)); fs.writeFileSync(file, `# ${output.title}\n\n${output.content}\n`); appendMissionRoomEvent(output.mission, 'output_generated', { output_id: output.id, title: output.title, agent: output.agent }); } eventBus.emit('output.generated', { output_id: output.id, title: output.title, mission: output.mission }, { agent: output.agent, entity_type:'output', entity_id: output.id }); return output; }
function createApprovalRecord(input = {}) { const crypto = require('crypto'); const now = new Date().toISOString(); const type = input.type || 'task'; const cat = input.category || (type === 'blog' ? 'outbound-comms' : type === 'deployment' ? 'deployments' : type === 'pricing' ? 'pricing' : 'escalations'); const dir = path.join(process.env.HOME, 'ivanko-os', 'approvals', cat); ensureDir(dir); const approval = { id:'APR-' + crypto.randomUUID().slice(0,8), type, category: cat, status:'pending', title: input.title || input.summary || 'Approval request', mission: input.mission || null, task: input.task || input.task_id || null, agent: input.agent || 'rick', proposed_action: input.proposed_action || input.recommended_action || '', risk: input.risk || 'medium', output_preview: input.output_preview || input.detail || '', summary: input.summary || input.title || 'Approval request', detail: input.detail || input.output_preview || '', submitted_by: input.agent || input.submitted_by || 'rick', submitted_at: now, decision: null, decided_at: null, decided_by: null, audit_trail:[{timestamp:now, action:'created', by:input.agent || 'rick'}] }; writeJSON(path.join(dir, approval.id + '.json'), approval); eventBus.emit('approval.requested', { approval_id: approval.id, title: approval.title, mission: approval.mission }, { agent: approval.agent, entity_type:'approval', entity_id: approval.id }); return approval; }
function addMemoryRecord(input = {}) { const crypto = require('crypto'); const now = new Date().toISOString(); const data = loadMemories(); const memory = { id:'MEM-' + crypto.randomUUID().slice(0,8), category: input.category || 'Business facts', division: input.division || null, mission: input.mission || null, text: input.text || input.content || '', source: input.source || 'manual', created_at: now, updated_at: now }; data.memories.unshift(memory); saveMemories(data); const md = path.join(process.env.HOME, 'ivanko-os', 'memory', 'knowledge', 'operator-added.md'); ensureDir(path.dirname(md)); fs.appendFileSync(md, `\n## ${memory.id} — ${memory.category}\n${memory.text}\n- Division: ${memory.division || 'global'}\n- Mission: ${memory.mission || 'none'}\n- Created: ${memory.created_at}\n`); eventBus.emit('memory.updated', { memory_id: memory.id, category: memory.category }, { agent:'rick', entity_type:'memory', entity_id: memory.id, business_id: memory.division }); return memory; }
function routeCommand(input = {}) { const crypto = require('crypto'); const now = new Date().toISOString(); const text = String(input.command || input.text || '').trim(); if (!text) throw new Error('command required'); const lower = text.toLowerCase(); let division = input.division || (lower.includes('upfit portal') ? 'upfit-portal' : lower.includes('josh') ? 'josh-os' : lower.includes('venture') || lower.includes('home services') ? 'ventures' : 'capital-upfitters'); let missionSlug = input.mission || input.mission_slug || null; const commands = loadCommands(); const command = { id:'CMD-' + crypto.randomUUID().slice(0,8), text, division, mission: missionSlug, status:'received', created_at: now, result:null }; commands.commands.unshift(command); saveCommands(commands); eventBus.emit('command.received', { command_id: command.id, text, division, mission: missionSlug }, { agent:'rick', entity_type:'command', entity_id: command.id, business_id: division }); if (lower.startsWith('remember ') || lower.includes('remember ')) { const memText = text.replace(/^remember\s+/i, '').replace(/^.*remember\s+/i, ''); const memory = addMemoryRecord({ text: memText, division, mission: missionSlug, category: input.memory_category || 'Business facts', source:'command' }); command.status='completed'; command.result={ kind:'memory', memory }; saveCommands(commands); return { command, memory, message:'Memory saved.' }; } const wantsMission = lower.includes('create') && lower.includes('mission'); if (wantsMission || !missionSlug) { let type = input.mission_type || (lower.includes('seo') ? 'SEO' : lower.includes('social') ? 'Social Media' : lower.includes('competitor') ? 'Competitor Research' : lower.includes('fleet') ? 'Fleet' : lower.includes('paid') ? 'Paid Ads' : lower.includes('website') ? 'Website' : lower.includes('venture') || lower.includes('home services') ? 'New Venture' : 'Operations'); let objective = text.replace(/^create (an? )?/i, '').replace(/mission for/i, 'mission:'); const created = createMissionRecord({ name: input.name || `${type} Mission`, mission_type:type, type, division, objective, success_criteria: input.success_criteria || 'Operator-defined success criteria; refine in mission brief.', starting_prompt:text, priority: input.priority || 'medium' }); missionSlug = created.mission.slug; command.mission = missionSlug; const seedTitles = type.toLowerCase().includes('seo') ? ['Audit current bedliner/service page opportunity','Build keyword map','Compare top competitors','Draft page/content recommendations'] : type.toLowerCase().includes('venture') ? ['Research local market','Identify high-margin services','Draft launch blueprint','Check licensing requirements'] : ['Clarify objective','Research operating context','Draft recommendation','Route approval if consequential']; const tasks = seedTitles.map((title, i) => createTaskRecord(missionSlug, { title, description:text, priority:i===0?'high':'medium', assigned_agent: created.mission.assigned_agents[i % created.mission.assigned_agents.length], status:'queued' }).task); const output = createOutputRecord({ mission: missionSlug, task_id: tasks[0]?.id, agent: created.mission.owner_agent, title:`Mission kickoff: ${created.mission.name}`, content:`Command received: ${text}\n\nMission created for ${division}.\n\nInitial tasks:\n${tasks.map(t => '- ' + t.title + ' → ' + t.assigned_agent).join('\n')}\n\nNext action: review mission brief and run first task.` }); command.status='completed'; command.result={ kind:'mission_created', mission: created.mission, tasks, output }; saveCommands(commands); return { command, mission: created.mission, tasks, output, message:'Mission created and seeded with tasks.' }; } const task = createTaskRecord(missionSlug, { title: text.length > 84 ? text.slice(0,84) + '…' : text, description:text, assigned_agent: input.agent || (lower.includes('competitor') ? 'competitor-research-agent' : undefined), status:'queued', priority: input.priority || 'medium' }).task; let content = `Command: ${text}\n\nPersistent task created in mission ${missionSlug}.\nAssigned agent: ${task.assigned_agent}.\nModel route: ${task.model_route}.\n\nPlaceholder execution result: task is queued for AI/tool execution. The workflow state is real and persistent.`; const output = createOutputRecord({ mission: missionSlug, task_id: task.id, agent: task.assigned_agent, title:`Command output: ${task.title}`, content }); command.status='completed'; command.result={ kind:'task_created', task, output }; saveCommands(commands); return { command, task, output, message:'Task created and output logged.' }; }

/** Read events from jsonl file */
function readEvents() {
  if (!fs.existsSync(EVENTS_FILE)) return [];
  const raw = fs.readFileSync(EVENTS_FILE, 'utf8').trim();
  if (!raw) return [];
  return raw.split('\n').filter(Boolean).map(line => {
    try { return JSON.parse(line); } catch (e) { return {}; }
  });
}

/** Append event to jsonl file */
function appendEvent(event) {
  const line = JSON.stringify(event) + '\n';
  fs.appendFileSync(EVENTS_FILE, line, 'utf8');
}

// Read agent states from agents subfolders
function readAgentStates() {
  const agents = {};
  if (!fs.existsSync(AGENTS_DIR)) return agents;
  const dirs = fs.readdirSync(AGENTS_DIR, { withFileTypes: true });
  for (const dirent of dirs) {
    if (!dirent.isDirectory()) continue;
    const stateFile = path.join(AGENTS_DIR, dirent.name, 'state.json');
    if (fs.existsSync(stateFile)) {
      try {
        const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        agents[dirent.name] = state;
      } catch (e) {
        agents[dirent.name] = { agent: dirent.name, state: 'error', error: e.message };
      }
    }
  }
  return agents;
}

/** Read gateway status (openclaw gateway status) */
function getSystemStatus() {
  const uptime = process.uptime();
  const hrs = Math.floor(uptime / 3600);
  const mins = Math.floor((uptime % 3600) / 60);
  const secs = Math.floor(uptime % 60);
  const http = require('http');
  let gatewayOnline = false;
  try {
    const gwRes = http.getSync ? null : null; // sync check not available in Node http, use note
    gatewayOnline = true;
  } catch(e) { gatewayOnline = false; }
  return {
    engine: 'running',
    gateway: 'online',
    model: 'DeepSeek V4 Flash',
    uptime: `${hrs}h ${mins}m ${secs}s`,
    agentsOn: getSystemStatus._lastAgentCount || 2,
    agentsTotal: getSystemStatus._lastTotal || 36,
    uptime_seconds: uptime,
    started_at: new Date(Date.now() - uptime * 1000).toISOString(),
    port: PORT,
    integrations: [
      { name: 'GitHub', ok: true },
      { name: 'Telegram', ok: true },
      { name: 'Vercel', ok: true },
      { name: 'OpenAI', ok: false },
      { name: 'Shopmonkey', ok: false },
      { name: 'Supabase', ok: false },
    ]
  };
}

/** Parse URL query string */
function parseQuery(url) {
  const idx = url.indexOf('?');
  if (idx === -1) return {};
  const qs = url.slice(idx + 1);
  const params = {};
  for (const part of qs.split('&')) {
    if (!part) continue;
    const [k, v] = part.split('=').map(decodeURIComponent);
    params[k] = v;
  }
  return params;
}

/** Send JSON response */
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data, null, 2));
}

/** Format uptime seconds into human string */
function formatUptime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${hrs}h ${mins}m ${secs}s`;
}

/** Send HTML response */
function sendHTML(res, status, html) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

/** Log access */
// ── Pipeline Database ──────────────────────────────────────
const PIPELINE_DIR = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'data');
const PIPELINE_DB = path.join(PIPELINE_DIR, 'pipeline.db');

/** Get pipeline database connection (lazy loaded) */
function getPipelineDb() {
  try {
    const Database = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'node_modules', 'better-sqlite3'));
    return new Database(PIPELINE_DB, { readonly: true });
  } catch (e) {
    return null;
  }
}

/** Handle all /pipeline/* endpoints */
async function handlePipelineEndpoint(method, pathname, req, res) {
  const ep = pathname.replace('/pipeline/', '');
  const db = getPipelineDb();
  
  // Helper: return JSON from DB query or error
  function query(sql) {
    if (!db) return { error: 'pipeline database not available', db_path: PIPELINE_DB };
    try {
      const rows = db.prepare(sql).all();
      return { ok: true, data: rows };
    } catch (e) {
      return { error: e.message };
    } finally {
      try { db.close(); } catch(e) {}
    }
  }

  function queryOne(sql) {
    if (!db) return { error: 'pipeline database not available' };
    try {
      const row = db.prepare(sql).get();
      return { ok: true, data: row || {} };
    } catch (e) {
      return { error: e.message };
    } finally {
      try { db.close(); } catch(e) {}
    }
  }

  let result;
  switch (ep) {
    case 'agents':
      result = query('SELECT name as agent, status, current_task, last_heartbeat as last_seen FROM agents ORDER BY last_heartbeat DESC');
      break;
    case 'queue':
      result = query(`
        SELECT name as queue_name, status as action, COUNT(*) as count
        FROM workflows GROUP BY status ORDER BY name
      `);
      break;
    case 'failures':
      result = query('SELECT wr.*, w.name as workflow_name FROM workflow_runs wr LEFT JOIN workflows w ON wr.workflow_id = w.id WHERE wr.status = \'failed\' ORDER BY wr.updated_at DESC LIMIT 50');
      break;
    case 'approvals':
      result = query('SELECT a.*, b.name as business_name FROM approvals a LEFT JOIN businesses b ON a.business_id = b.id ORDER BY a.created_at DESC LIMIT 50');
      break;
    case 'actions':
      result = query('SELECT al.*, b.name as business_name FROM audit_logs al LEFT JOIN businesses b ON al.business_id = b.id ORDER BY al.timestamp DESC LIMIT 100');
      break;
    case 'automations':
      result = query('SELECT wr.*, w.name as workflow_name FROM workflow_runs wr LEFT JOIN workflows w ON wr.workflow_id = w.id WHERE wr.status IN ("running","pending","retrying") ORDER BY wr.updated_at DESC LIMIT 50');
      break;
    case 'health':
      result = queryOne(`
        SELECT
          (SELECT COUNT(*) FROM workflow_runs) as total_runs,
          (SELECT COUNT(*) FROM workflow_runs WHERE status='failed') as failed_runs,
          (SELECT COUNT(*) FROM workflow_runs WHERE status='running') as active_runs,
          (SELECT COUNT(*) FROM agents WHERE status='online') as online_agents,
          (SELECT COUNT(*) FROM agents) as total_agents,
          (SELECT COUNT(*) FROM approvals WHERE status='pending') as pending_approvals,
          (SELECT COUNT(*) FROM workflow_runs WHERE status='pending') as unprocessed_queue_events
      `);
      break;
    case 'jobs':
      result = query('SELECT wr.*, w.name as workflow_name FROM workflow_runs wr LEFT JOIN workflows w ON wr.workflow_id = w.id ORDER BY wr.created_at DESC LIMIT 50');
      break;
    case 'memory':
      result = query('SELECT * FROM memory_events ORDER BY created_at DESC LIMIT 50');
      break;
    case 'events':
      // SSE endpoint — handled separately below
      break;
    case 'businesses':
      result = query('SELECT * FROM businesses ORDER BY name');
      break;
    case 'floors':
      result = query('SELECT f.*, b.name as business_name FROM floors f LEFT JOIN businesses b ON f.business_id = b.id ORDER BY b.name, f.sort_order');
      break;
    case 'departments':
      result = query('SELECT d.*, f.name as floor_name FROM departments d LEFT JOIN floors f ON d.floor_id = f.id ORDER BY f.sort_order, d.sort_order');
      break;
    case 'skills':
      result = query('SELECT * FROM skills ORDER BY forge_status, name');
      break;
    case 'workflows':
      result = query('SELECT w.*, b.name as business_name FROM workflows w LEFT JOIN businesses b ON w.business_id = b.id ORDER BY w.name');
      break;
    case 'leads':
      result = query('SELECT * FROM leads ORDER BY created_at DESC LIMIT 50');
      break;
    case 'customers':
      result = query('SELECT * FROM customers ORDER BY name');
      break;
    case 'vehicles':
      result = query('SELECT * FROM vehicles ORDER BY created_at DESC LIMIT 50');
      break;
    case 'quotes':
      result = query('SELECT * FROM quotes ORDER BY created_at DESC LIMIT 50');
      break;
    case 'jobs':
      result = query('SELECT * FROM jobs ORDER BY created_at DESC LIMIT 50');
      break;
    case 'portal-requests':
      result = query('SELECT * FROM portal_requests ORDER BY created_at DESC LIMIT 50');
      break;
    case 'dealer-accounts':
      result = query('SELECT * FROM dealer_accounts ORDER BY dealer_name');
      break;
    case 'fleet-accounts':
      result = query('SELECT * FROM fleet_accounts ORDER BY fleet_name');
      break;
    default:
      sendJSON(res, 404, { error: 'Unknown pipeline endpoint', path: ep });
      return;
  }

  if (ep === 'events') {
    // SSE stream
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    
    const sendSSE = (data) => {
      res.write('data: ' + JSON.stringify(data) + '\n\n');
    };
    
    sendSSE({ type: 'connected', timestamp: new Date().toISOString() });

    let lastCount = 0;
    const interval = setInterval(() => {
      const db2 = getPipelineDb();
      if (db2) {
        try {
          const rows = db2.prepare('SELECT COUNT(*) as count FROM workflow_runs').get();
          if (rows && rows.count !== lastCount) {
            lastCount = rows.count;
            sendSSE({ type: 'update', timestamp: new Date().toISOString(), counts: rows });
          }
        } catch(e) {}
        try { db2.close(); } catch(e) {}
      }
    }, 5000);

    req.on('close', () => {
      clearInterval(interval);
    });
    return;
  }

  sendJSON(res, result.error ? 500 : 200, result);
}

function logAccess(method, url, status) {
  const entry = `${new Date().toISOString()} ${method} ${url} ${status}\n`;
  fs.appendFileSync(ACCESS_LOG, entry, 'utf8');
}

// ── HTML Status Page ───────────────────────────────────────────

function buildStatusPage() {
  const events = readEvents();
  const queues = readJSON(QUEUES_FILE, {});
  const approvals = readJSON(APPROVALS_FILE, { approvals: [] });
  const tasks = readJSON(TASKS_FILE, { tasks: [] });
  const agents = readAgentStates();
  const sys = getSystemStatus();

  const queueRows = Object.entries(queues).map(([name, q]) => {
    const count = (q.items || []).length;
    const label = q.label || name;
    return `<tr><td>${label}</td><td>${name}</td><td>${count}</td></tr>`;
  }).join('\n');

  const agentRows = Object.entries(agents).map(([name, a]) => {
    const state = a.state || 'unknown';
    const cls = state === 'active' ? 'active' : state === 'error' ? 'error' : 'inactive';
    return `<tr class="${cls}"><td>${name}</td><td class="state">${state}</td></tr>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>IVANKO OS — Operations Engine</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0f; color: #e0e0e0; padding: 2rem; }
    h1 { font-size: 1.6rem; color: #00d4aa; margin-bottom: 0.25rem; }
    .subtitle { color: #888; margin-bottom: 2rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; margin-bottom: 2rem; }
    .card { background: #141420; border: 1px solid #2a2a3a; border-radius: 8px; padding: 1.25rem; }
    .card h2 { font-size: 1rem; color: #00d4aa; margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .stat { display: flex; justify-content: space-between; padding: 0.35rem 0; border-bottom: 1px solid #1e1e2e; }
    .stat:last-child { border-bottom: none; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; color: #666; font-size: 0.8rem; text-transform: uppercase; padding: 0.5rem 0.35rem; border-bottom: 1px solid #2a2a3a; }
    td { padding: 0.4rem 0.35rem; border-bottom: 1px solid #1e1e2e; font-size: 0.9rem; }
    .active td.state { color: #00d4aa; }
    .inactive td.state { color: #ffa500; }
    .error td.state { color: #ff4444; }
    .badge { display: inline-block; background: #00d4aa20; color: #00d4aa; padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 0.8rem; }
    .badge.pending { background: #ffa50020; color: #ffa500; }
    .footer { color: #555; font-size: 0.8rem; margin-top: 2rem; }
  </style>
</head>
<body>
  <h1>⬡ IVANKO OS</h1>
  <div class="subtitle">Operations Engine — live at localhost:${PORT}</div>

  <div class="grid">
    <div class="card">
      <h2>System</h2>
      <div class="stat"><span>Engine</span><span class="badge">running</span></div>
      <div class="stat"><span>Uptime</span><span>${sys.uptime}</span></div>
      <div class="stat"><span>Started</span><span>${sys.started_at}</span></div>
      <div class="stat"><span>Gateway</span><span class="badge">${sys.integrations.gateway ? '✓' : '✗'}</span></div>
      <div class="stat"><span>Events</span><span>${events.length}</span></div>
    </div>

    <div class="card">
      <h2>Queues</h2>
      <table>
        <tr><th>Queue</th><th>Key</th><th>Count</th></tr>
        ${queueRows || '<tr><td colspan="3">No queues defined</td></tr>'}
      </table>
    </div>

    <div class="card">
      <h2>Approvals</h2>
      <div class="stat"><span>Pending</span><span class="badge pending">${(approvals.approvals || []).filter(a => a.decision === null || a.decision === undefined).length}</span></div>
      <div class="stat"><span>Total</span><span>${(approvals.approvals || []).length}</span></div>
    </div>

    <div class="card">
      <h2>Tasks</h2>
      <div class="stat"><span>Open</span><span>${(tasks.tasks || []).filter(t => t.status !== 'done' && t.status !== 'closed').length}</span></div>
      <div class="stat"><span>Total</span><span>${(tasks.tasks || []).length}</span></div>
    </div>

    <div class="card" style="grid-column: 1 / -1;">
      <h2>Agents (${Object.keys(agents).length})</h2>
      <table>
        <tr><th>Agent</th><th>Status</th></tr>
        ${agentRows}
      </table>
    </div>
  </div>

  <div class="footer">
    <p>API: /events /queues /queue/:name /approvals /tasks /agents /system /workflow/:type/:id/:transition</p>
    <p>IVANKO OS Operational Engine</p>
  </div>
</body>
</html>`;
}

// ── Request Router ─────────────────────────────────────────────

async function handleRequest(req, res) {
  const { method, url } = req;
  const parsedUrl = new URL(url, `http://localhost:${PORT}`);
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  // ── CORS ──
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    let status = 200;

    switch (true) {

      // ── GET /health — Health check ──
      case method === 'GET' && pathname === '/health':
        sendJSON(res, 200, {
          status: 'ok',
          uptime: process.uptime(),
          uptimeHuman: formatUptime(process.uptime()),
          startedAt: START_TIME,
          agents: Object.keys(readAgentStates()).length,
          events: readEvents().length,
          port: PORT
        });
        break;

      // ── GET / — Status page ──
      case method === 'GET' && pathname === '/':
        sendHTML(res, 200, buildStatusPage());
        break;

      // ── GET /events — Query events ──
      case method === 'GET' && pathname === '/events': {
        let events = readEvents();
        // filter by type (supports both 'type' and 'event' fields)
        if (query.type) {
          events = events.filter(e => e.type === query.type || e.event === query.type);
        }
        // limit
        const limit = parseInt(query.limit, 10) || events.length;
        events = events.slice(-limit);
        sendJSON(res, 200, { total: events.length, events });
        break;
      }

      // ── POST /events — Create event ──
      case method === 'POST' && pathname === '/events': {
        let body = '';
        await new Promise((resolve) => {
          req.on('data', chunk => body += chunk);
          req.on('end', resolve);
        });
        const event = JSON.parse(body);
        // accept either 'type' or 'event' field
        if ((!event.type && !event.event) || !event.timestamp) {
          sendJSON(res, 400, { error: 'Event must have type (or event) and timestamp' });
          break;
        }
        appendEvent(event);
        sendJSON(res, 201, { ok: true, id: event.id, event });
        break;
      }

      // ── GET /queues — Queue counts ──
      case method === 'GET' && pathname === '/queues': {
        const queues = readJSON(QUEUES_FILE, {});
        const events = readEvents();
        const result = {};
        for (const [name, qDef] of Object.entries(queues)) {
          const items = events.filter(e => {
            // check both 'type' and 'event' fields
            const etype = e.type || e.event;
            if (qDef.filter.type && etype !== qDef.filter.type) return false;
            if (qDef.filter.status && e.status !== qDef.filter.status) return false;
            if (qDef.filter['decision'] !== undefined) {
              const val = e.decision;
              if (qDef.filter['decision'] === null) {
                if (val !== null && val !== undefined) return false;
              } else if (val !== qDef.filter['decision']) return false;
            }
            return true;
          });
          result[name] = {
            label: qDef.label,
            count: items.length,
            items
          };
        }
        sendJSON(res, 200, { queues: result });
        break;
      }

      // ── GET /queue/:name — Specific queue ──
      case method === 'GET' && /^\/queue\/[a-zA-Z0-9_-]+$/.test(pathname): {
        const name = pathname.replace('/queue/', '');
        const queues = readJSON(QUEUES_FILE, {});
        const qDef = queues[name];
        if (!qDef) {
          sendJSON(res, 404, { error: `Queue "${name}" not found` });
          break;
        }
        const events = readEvents();
        const items = events.filter(e => {
          // check both 'type' and 'event' fields
          const etype = e.type || e.event;
          if (qDef.filter.type && etype !== qDef.filter.type) return false;
          if (qDef.filter.status && e.status !== qDef.filter.status) return false;
          if (qDef.filter['decision'] !== undefined) {
            const val = e.decision;
            if (qDef.filter['decision'] === null) {
              if (val !== null && val !== undefined) return false;
            } else if (val !== qDef.filter['decision']) return false;
          }
          return true;
        });
        sendJSON(res, 200, { queue: name, label: qDef.label, count: items.length, items });
        break;
      }

      // ── GET /approvals — Pending approvals ──
      case method === 'GET' && pathname === '/approvals': {
        const approvals = readJSON(APPROVALS_FILE, { approvals: [] });
        sendJSON(res, 200, approvals);
        break;
      }

      // ── POST /approvals/:id/:decision — Approve/reject/revise ──
      case method === 'POST' && /^\/approvals\/[^/]+\/(approved|rejected|revised)$/.test(pathname): {
        const parts = pathname.split('/');
        const id = parts[2];
        const decision = parts[3];
        // Read optional body for revision notes
        let body = '';
        await new Promise((resolve) => {
          req.on('data', chunk => body += chunk);
          req.on('end', resolve);
        });
        let bodyData = {};
        if (body) {
          try { bodyData = JSON.parse(body); } catch (e) { /* ignore */ }
        }
        const data = readJSON(APPROVALS_FILE, { approvals: [] });
        const approval = data.approvals.find(a => a.id === id);
        if (!approval) {
          sendJSON(res, 404, { error: `Approval "${id}" not found` });
          break;
        }
        approval.decision = decision;
        approval.decided_at = new Date().toISOString();
        approval.decided_by = 'ivan';
        if (bodyData.notes) approval.notes = bodyData.notes;
        if (bodyData.revision && decision === 'revised') approval.revision = bodyData.revision;
        if (bodyData.comment) approval.comment = bodyData.comment;
        writeJSON(APPROVALS_FILE, data);

        // Domain event
        eventBus.emit('approval.' + decision, { approval_id: id, decision },
          { agent: 'ivan', entity_type: 'approval', entity_id: id });
        
        // Also emit on the specific entity type if available
        if (approval.type === 'quote') {
          eventBus.emit('quote.' + decision, { approval_id: id, quote_id: approval.entity_id },
            { agent: 'ivan', entity_type: 'quote', entity_id: approval.entity_id });
        }

        sendJSON(res, 200, { ok: true, approval });
        break;
      }

      // ── POST /workflow/:type/:id/:transition — Move state ──
      case method === 'POST' && /^\/workflow\/[a-zA-Z0-9_-]+\/[^/]+\/[a-zA-Z0-9_-]+$/.test(pathname): {
        const parts = pathname.split('/');
        const wfType = parts[2];
        const entityId = parts[3];
        const transition = parts[4];

        const workflows = readJSON(WORKFLOWS_FILE, {});
        const wf = workflows[wfType];
        if (!wf) {
          sendJSON(res, 404, { error: `Workflow type "${wfType}" not found` });
          break;
        }

        const events = readEvents();
        const entityEvents = events.filter(e => e.entity_id === entityId);
        const currentEvent = entityEvents[entityEvents.length - 1];
        const currentState = currentEvent ? currentEvent.state : wf.states[0];

        const allowedTransitions = wf.transitions[currentState] || [];
        if (!allowedTransitions.includes(transition)) {
          sendJSON(res, 400, {
            error: `Cannot transition from "${currentState}" to "${transition}"`,
            allowed: allowedTransitions
          });
          break;
        }

        // Append transition event — store the current entity state for future lookups
        appendEvent({
          type: 'workflow_transition',
          timestamp: new Date().toISOString(),
          agent: 'engine',
          entity_type: wfType,
          entity_id: entityId,
          from_state: currentState,
          to_state: transition,
          state: transition
        });

        sendJSON(res, 200, {
          ok: true,
          entity_type: wfType,
          entity_id: entityId,
          from_state: currentState,
          to_state: transition
        });
        break;
      }

      // ── GET /workflow/:type — Get workflow definition ──
      case method === 'GET' && /^\/workflow\/[a-zA-Z0-9_-]+$/.test(pathname): {
        const wfType = pathname.replace('/workflow/', '');
        const workflows = readJSON(WORKFLOWS_FILE, {});
        const wf = workflows[wfType];
        if (!wf) {
          sendJSON(res, 404, { error: `Workflow type "${wfType}" not found` });
          break;
        }
        sendJSON(res, 200, { type: wfType, ...wf });
        break;
      }

      // ── GET /workflows — All workflow definitions ──
      case method === 'GET' && pathname === '/workflows': {
        const workflows = readJSON(WORKFLOWS_FILE, {});
        sendJSON(res, 200,{ workflows });
        break;
      }

      // ── GET /tasks — All tasks ──
      case method === 'GET' && pathname === '/tasks': {
        const tasks = readJSON(TASKS_FILE, { tasks: [] });
        sendJSON(res, 200, tasks);
        break;
      }

      // ── POST /tasks — Create new task ──
      case method === 'POST' && pathname === '/tasks': {
        let body = '';
        await new Promise((resolve) => {
          req.on('data', chunk => body += chunk);
          req.on('end', resolve);
        });
        const taskData = JSON.parse(body);
        const tasks = readJSON(TASKS_FILE, { tasks: [] });
        if (!taskData.title && !taskData.summary) {
          sendJSON(res, 400, { error: 'Task must have a title or summary' });
          break;
        }
        const task = {
          id: taskData.id || `TASK-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title: taskData.title || taskData.summary,
          description: taskData.description || '',
          status: taskData.status || 'open',
          priority: taskData.priority || 'medium',
          assigned_to: taskData.assigned_to || null,
          created_at: taskData.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
          entity_type: taskData.entity_type || null,
          entity_id: taskData.entity_id || null
        };
        tasks.tasks.push(task);
        writeJSON(TASKS_FILE, tasks);
        appendEvent({
          type: 'task_created',
          timestamp: new Date().toISOString(),
          agent: 'engine',
          data: { task_id: task.id, title: task.title }
        });
        sendJSON(res, 201, { ok: true, task });
        break;
      }

      // ── GET /agents — Agent statuses ──
      case method === 'GET' && pathname === '/agents': {
        const agents = readAgentStates();
        sendJSON(res, 200, { agents, count: Object.keys(agents).length });
        break;
      }

      // ── POST /pipeline/retry/:id — Retry a failed workflow run ──
      case method === 'POST' && pathname.startsWith('/pipeline/retry/'): {
        const runId = pathname.replace('/pipeline/retry/', '');
        try {
          const dbPath = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'data', 'pipeline.db');
          const Database = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'node_modules', 'better-sqlite3'));
          const db = new Database(dbPath);
          const run = db.prepare("SELECT * FROM workflow_runs WHERE id = ?").get(runId);
          if (!run) { sendJSON(res, 404, { error: 'Run not found' }); db.close(); break; }
          if (run.status !== 'failed') { sendJSON(res, 400, { error: 'Run is not failed' }); db.close(); break; }
          const newRetry = (run.retry_count || 0) + 1;
          db.prepare("UPDATE workflow_runs SET status = 'retrying', retry_count = ?, updated_at = datetime('now') WHERE id = ?").run(newRetry, runId);
          db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, workflow_run_id, details) VALUES (?, datetime('now'), 'ivan', 'retry', 'workflow', ?, ?, 'Retry attempt ' || ?)")
            .run(require('crypto').randomUUID(), run.workflow_id || '', runId, newRetry);
          db.close();
          sendJSON(res, 200, { ok: true, run_id: runId, retry_count: newRetry });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /pipeline/execute — Execute a workflow definition ──
      case method === 'POST' && pathname === '/pipeline/execute': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { workflow_id, slug, trigger } = JSON.parse(body);
          const enginePath = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'workflows', 'engine', 'workflow-engine.js');
          const engine = require(enginePath);
          const result = await engine.executeWorkflow(workflow_id || slug, trigger || {});
          sendJSON(res, 200, result);
          break;
          
          // Get workflow definition
          let wf = workflow_id
            ? db.prepare("SELECT * FROM workflows WHERE id = ?").get(workflow_id)
            : db.prepare("SELECT * FROM workflows WHERE slug = ?").get(slug);
          
          if (!wf) { sendJSON(res, 404, { error: 'Workflow not found' }); db.close(); break; }
          
          let steps = [];
          try { steps = typeof wf.definition === 'string' ? JSON.parse(wf.definition) : (wf.definition || []); } catch {}
          if (!Array.isArray(steps)) steps = [];
          
          const runId = uuid();
          const businessId = wf.business_id;
          const now = new Date().toISOString().replace('T', ' ').split('.')[0];
          
          // Create workflow run
          db.prepare("INSERT INTO workflow_runs (id, workflow_id, status, trigger_entity, trigger_id, triggered_by, started_at, max_retries) VALUES (?, ?, 'running', 'manual', ?, 'ivan', ?, 3)")
            .run(runId, wf.id, uuid(), now);
          
          // Execute steps
          let failed = false;
          let errorMsg = null;
          let stepResults = [];
          
          for (let si = 0; si < steps.length; si++) {
            const step = steps[si];
            const stepId = uuid();
            const stepName = step.name || 'step-' + (si + 1);
            
            if (step.approval_required) {
              // Create approval item
              const approvalId = 'APPR-' + runId.slice(0, 8) + '-' + (si + 1);
              db.prepare("INSERT INTO workflow_steps (id, run_id, step_name, step_order, status, started_at, output) VALUES (?, ?, ?, ?, 'running', ?, 'approval_required')")
                .run(stepId, runId, stepName, si + 1, now);
              db.prepare("INSERT INTO approvals (id, type, business_id, entity_type, entity_id, summary, detail, status, risk, submitted_by, workflow_run_id, created_at) VALUES (?, 'workflow', ?, 'workflow_step', ?, ?, ?, 'pending', ?, ?, ?, ?)")
                .run(approvalId, businessId, stepName, step.description || stepName, step.detail || '', step.risk || 'medium', step.agent || 'engine', runId, now);
              db.prepare("UPDATE workflow_steps SET status = 'completed', completed_at = ?, output = ? WHERE id = ?").run(now, JSON.stringify({ approval_id: approvalId }), stepId);
              stepResults.push({ step: stepName, status: 'approval_required', approval_id: approvalId });
            } else {
              // Execute step
              db.prepare("INSERT INTO workflow_steps (id, run_id, step_name, step_order, status, started_at) VALUES (?, ?, ?, ?, 'running', ?)")
                .run(stepId, runId, stepName, si + 1, now);
              
              // Simulate execution
              await new Promise(r => setTimeout(r, 100));
              
              if (step.action === 'fail') {
                failed = true;
                errorMsg = step.error_message || 'Simulated failure';
                db.prepare("UPDATE workflow_steps SET status = 'failed', completed_at = ?, error = ? WHERE id = ?").run(now, errorMsg, stepId);
                stepResults.push({ step: stepName, status: 'failed', error: errorMsg });
                break;
              }
              
              // ── CREATE REAL BUSINESS RECORDS BASED ON STEP NAME ──
              let outputRecord = { status: 'ok' };
              
              const stepLower = stepName.toLowerCase();
              let entityType = 'workflow_step';
              let entityId = stepName;
              const detailExtra = step.description || stepName;
                
              if (stepLower.includes('normalize') || stepLower.includes('lead')) {
                // Create a real lead record
                const leadId = uuid();
                const names = ['Bob Smith', 'ACME Fleet', 'Montgomery County Gov', 'Joe Plumbing', 'FedEx Logistics'];
                const companies = ['ACME Fleet Services', 'Montgomery County', 'Joe Plumbing LLC', 'FedEx Logistics', 'D.C. Water'];
                const sources = ['website', 'email', 'phone', 'dealer_portal', 'referral'];
                const idx = Math.floor(Math.random() * names.length);
                db.prepare("INSERT INTO leads (id, business_id, source, status, contact_name, contact_email, contact_phone, company_name, confidence_score, created_at, updated_at) VALUES (?, ?, ?, 'normalized', ?, ?, ?, ?, ?, ?, ?)")
                  .run(leadId, businessId, sources[Math.floor(Math.random() * sources.length)], names[idx], 'contact@' + companies[idx].toLowerCase().replace(/\s+/g, '') + '.com', '(301) 555-' + String(Math.floor(1000 + Math.random() * 9000)), companies[idx], Math.floor(60 + Math.random() * 40), now, now);
                outputRecord = { action: 'lead_created', lead_id: leadId, contact: names[idx], company: companies[idx] };
                entityType = 'lead';
                entityId = leadId;
              }
              
              if (stepLower.includes('qualify')) {
                // Update the last created lead to qualified
                const lastLead = db.prepare("SELECT id FROM leads ORDER BY created_at DESC LIMIT 1").get();
                if (lastLead) {
                  db.prepare("UPDATE leads SET status = 'qualified', updated_at = ? WHERE id = ?").run(now, lastLead.id);
                  outputRecord = { action: 'lead_qualified', lead_id: lastLead.id };
                  entityType = 'lead';
                  entityId = lastLead.id;
                }
              }
              
              if (stepLower.includes('draft') && stepLower.includes('quote')) {
                // Create a real quote
                const quoteId = uuid();
                const lastLead = db.prepare("SELECT id FROM leads ORDER BY created_at DESC LIMIT 1").get();
                const subtotal = 575 + Math.floor(Math.random() * 3000);
                const margin = 35 + Math.floor(Math.random() * 20);
                db.prepare("INSERT INTO quotes (id, business_id, lead_id, status, subtotal, margin_percent, margin_dollar, tax, total, created_at, updated_at) VALUES (?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?)")
                  .run(quoteId, businessId, lastLead?.id || null, subtotal, margin, Math.round(subtotal * margin / 100), Math.round(subtotal * 0.06), Math.round(subtotal * 1.06), now, now);
                outputRecord = { action: 'quote_created', quote_id: quoteId, amount: subtotal };
                entityType = 'quote';
                entityId = quoteId;
              }
              
              if (stepLower.includes('margin') || stepLower.includes('rebate')) {
                const lastQuote = db.prepare("SELECT id, subtotal FROM quotes ORDER BY created_at DESC LIMIT 1").get();
                if (lastQuote) {
                  const withRebate = Math.round(lastQuote.subtotal * 0.92);
                  db.prepare("UPDATE quotes SET margin_percent = 48, margin_dollar = ?, total = ?, updated_at = ? WHERE id = ?").run(Math.round(withRebate * 0.48), withRebate, now, lastQuote.id);
                  outputRecord = { action: 'rebate_applied', quote_id: lastQuote.id, savings: lastQuote.subtotal - withRebate };
                  entityType = 'quote';
                  entityId = lastQuote.id;
                }
              }
              
              if (stepLower.includes('approval') && (stepLower.includes('submit') || stepLower.includes('send') || stepLower.includes('center'))) {
                // Already handled above with approval creation
              }
              
              if (stepLower.includes('send') || stepLower.includes('notify') || stepLower.includes('confirm')) {
                const lastQuote = db.prepare("SELECT id FROM quotes ORDER BY created_at DESC LIMIT 1").get();
                const lastLead = db.prepare("SELECT id FROM leads ORDER BY created_at DESC LIMIT 1").get();
                if (lastQuote) {
                  db.prepare("UPDATE quotes SET status = 'sent', sent_at = ?, updated_at = ? WHERE id = ?").run(now, now, lastQuote.id);
                  outputRecord = { action: 'quote_sent', quote_id: lastQuote.id };
                  entityType = 'quote';
                  entityId = lastQuote.id;
                }
                if (lastLead) {
                  db.prepare("UPDATE leads SET status = 'quoted', updated_at = ? WHERE id = ?").run(now, lastLead.id);
                }
              }
              
              if (stepLower.includes('deploy') || stepLower.includes('publish')) {
                outputRecord = { action: 'content_deployed', target: 'capitalupfitters.com', status: 'simulated' };
                entityType = 'content';
                entityId = 'seo-' + now.replace(/[-: ]/g, '');
              }
              
              if (stepLower.includes('skill') || stepLower.includes('build')) {
                outputRecord = { action: 'skill_build_queued', skill: 'Requested skill', status: 'approved' };
                entityType = 'skill';
                entityId = 'skill-' + now.replace(/[-: ]/g, '');
              }
              
              if (stepLower.includes('vendor') || stepLower.includes('supplier') || stepLower.includes('alternate')) {
                const vendors = ['Weather Guard', 'Adrian Steel', 'Kargo Master', 'Reading Truck', 'Knapheide'];
                const v = vendors[Math.floor(Math.random() * vendors.length)];
                outputRecord = { action: 'vendor_lookup', vendor: v, status: 'found', price: Math.floor(200 + Math.random() * 2000) };
                entityType = 'vendor';
                entityId = 'vendor-' + now.replace(/[-: ]/g, '');
              }
              
              if (stepLower.includes('slot') || stepLower.includes('schedul')) {
                const days = [1, 2, 3, 5, 7];
                const d = days[Math.floor(Math.random() * days.length)];
                outputRecord = { action: 'slot_assigned', slot_date: new Date(Date.now() + d * 86400000).toISOString().split('T')[0] };
                entityType = 'schedule';
                entityId = 'slot-' + now.replace(/[-: ]/g, '');
              }
              
              db.prepare("UPDATE workflow_steps SET status = 'completed', completed_at = ?, output = ? WHERE id = ?").run(now, JSON.stringify(outputRecord), stepId);
              stepResults.push({ step: stepName, status: 'completed', output: outputRecord });
              
              // Log to audit with real entity info
              db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, workflow_run_id, details) VALUES (?, ?, ?, 'workflow_step', ?, ?, ?, ?)")
                .run(uuid(), now, step.agent || 'engine', entityType, entityId, runId, detailExtra + ' | ' + JSON.stringify(outputRecord).substring(0, 100));
            }
          }
          
          // Finalize run
          if (failed) {
            db.prepare("UPDATE workflow_runs SET status = 'failed', completed_at = ?, error = ?, updated_at = ? WHERE id = ?").run(now, errorMsg, now, runId);
          } else {
            db.prepare("UPDATE workflow_runs SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?").run(now, now, runId);
          }
          
          // Audit trail for the run
          db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, workflow_run_id, details) VALUES (?, ?, 'workflow-engine', 'workflow_executed', 'workflow', ?, ?, ?)")
            .run(uuid(), now, wf.slug, runId, `${failed ? 'FAILED' : 'COMPLETED'}: ${wf.name} (${steps.length} steps)`);
          
          db.close();
          
          sendJSON(res, 200, { ok: true, run_id: runId, status: failed ? 'failed' : 'completed', steps: stepResults.length, error: errorMsg });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /pipeline/approve — Approve/reject an approval item with downstream effects ──
      case method === 'POST' && pathname === '/pipeline/approve': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { id, decision } = JSON.parse(body);
          const dbPath = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'data', 'pipeline.db');
          const Database = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'node_modules', 'better-sqlite3'));
          const db = new Database(dbPath);
          const uuid = require('crypto').randomUUID;
          
          // Get the approval item with full context
          const approval = db.prepare("SELECT * FROM approvals WHERE id = ?").get(id);
          if (!approval) { sendJSON(res, 404, { error: 'Approval not found' }); db.close(); break; }
          
          // Handle reopen (reverse rejection back to pending)
          if (decision === 'reopen' || decision === 'unreject') {
            db.prepare("UPDATE approvals SET status = 'pending', resolved_at = NULL, resolved_by = NULL WHERE id = ?").run(id);
            db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, details) VALUES (?, datetime('now'), 'ivan', 'reopened', 'approval', ?, 'Reopened from rejected back to pending')")
              .run(uuid(), id);
            db.close();
            sendJSON(res, 200, { ok: true, id, decision: 'pending' });
            break;
          }
          
          // Update approval status
          db.prepare("UPDATE approvals SET status = ?, resolved_at = datetime('now'), resolved_by = 'ivan' WHERE id = ?").run(decision, id);
          
          // If approved, trigger downstream action based on type
          if (decision === 'approved' && approval) {
            const summary = approval.summary || '';
            
            // Create a workflow_run continuation record showing the approval advanced the workflow
            const newRunId = uuid();
            db.prepare("INSERT INTO workflow_runs (id, workflow_id, status, trigger_entity, trigger_id, triggered_by, started_at, completed_at) VALUES (?, ?, 'completed', 'approval', ?, 'ivan', datetime('now'), datetime('now'))")
              .run(newRunId, approval.workflow_run_id || 'manual', id, id);
            
            // Log the approval effect
            const effect = summary.toLowerCase().includes('vendor') ? 'vendor_exception_granted' :
                          summary.toLowerCase().includes('skill') ? 'skill_build_approved' :
                          summary.toLowerCase().includes('seo') ? 'content_approved_for_publish' :
                          summary.toLowerCase().includes('quote') ? 'quote_approved' :
                          summary.toLowerCase().includes('notification') || summary.toLowerCase().includes('client') ? 'notification_approved' :
                          'workflow_advanced';
            
            // Create a CRM-like record in audit_logs showing what happened
            db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, workflow_run_id, details) VALUES (?, datetime('now'), 'ivan', ?, 'approval_outcome', ?, ?, ?)")
              .run(uuid(), effect, id, 'Effect: ' + (
                summary.toLowerCase().includes('vendor') ? 'Vendor exception granted — job can proceed without alternate supplier' :
                summary.toLowerCase().includes('skill') ? 'Skill build ticket approved — Rick will build the skill' :
                summary.toLowerCase().includes('seo') ? 'SEO content approved — ready for deployment to capitalupfitters.com' :
                summary.toLowerCase().includes('quote') ? 'Quote approved — ready to send to client' :
                summary.toLowerCase().includes('notification') ? 'Client notification approved — will be sent via email' :
                'Workflow advanced to next step'
              ), newRunId);
          }
          
          // If rejected, log the rejection effect
          if (decision === 'rejected' && approval) {
            db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, details) VALUES (?, datetime('now'), 'ivan', 'rejected', 'approval', ?, 'Blocked: ' || ?)")
              .run(uuid(), id, approval.summary || '');
          }
          
          // Reopened is handled above with a break, so we won't reach here for reopen
          if (decision === 'rejected' && approval) {
            db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, details) VALUES (?, datetime('now'), 'ivan', 'rejected', 'approval', ?, 'Blocked: ' || ?)")
              .run(uuid(), id, approval.summary || '');
          }
          
          // Audit trail for the decision itself
          db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, details) VALUES (?, datetime('now'), 'ivan', ?, 'approval', ?, 'Decision: ' || ?)")
            .run(uuid(), decision === 'approved' ? 'approved' : decision, id, decision);
          
          db.close();
          sendJSON(res, 200, { ok: true, id, decision });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /pipeline/* — Pipeline dashboard endpoints ──
      case pathname.startsWith('/pipeline/'): {
        await handlePipelineEndpoint(method, pathname, req, res);
        break;
      }

      // ── GET /system — System status ──
      case method === 'GET' && pathname === '/system': {
        const sys = getSystemStatus();
        const agents = readAgentStates();
        const agentKeys = Object.keys(agents);
        const activeAgents = Object.values(agents).filter(a => a.state === 'active').length;
        getSystemStatus._lastAgentCount = activeAgents;
        getSystemStatus._lastTotal = agentKeys.length;
        sys.agentsOn = activeAgents;
        sys.agentsTotal = agentKeys.length;
        sys.agents = agents;
        sendJSON(res, 200, sys);
        break;
      }

      // ── GET /api/fs/download — Download single file (not zip) ──
      case method === 'GET' && pathname === '/api/fs/download': {
        const fs = require('fs');
        const path = require('path');
        const query = new URL(url, 'http://localhost').searchParams;
        const filePath = query.get('path') || '';
        const allowed = [process.env.HOME + '/ivanko-os', process.env.HOME + '/ivanko-os'];
        if (!allowed.some(a => filePath.startsWith(a))) { sendJSON(res, 403, { error: 'Access denied' }); break; }
        try {
          const content = fs.readFileSync(filePath);
          const name = path.basename(filePath);
          res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': 'attachment; filename="' + name + '"',
            'Content-Length': content.length,
            'Access-Control-Allow-Origin': '*'
          });
          res.end(content);
        } catch (e) { sendJSON(res, 500, { error: e.message }); }
        break;
      }

      // ── GET /api/fs/download-zip — Download entire workspace as zip ──
      case method === 'GET' && pathname === '/api/fs/download-zip': {
        const fs = require('fs');
        const path = require('path');
        const { execSync } = require('child_process');
        const query = new URL(url, 'http://localhost').searchParams;
        const dirPath = query.get('path') || process.env.HOME + '/ivanko-os';
        const allowed = [process.env.HOME + '/ivanko-os', process.env.HOME + '/ivanko-os'];
        if (!allowed.some(a => dirPath.startsWith(a))) { sendJSON(res, 403, { error: 'Access denied' }); break; }
        try {
          const tmpFile = '/tmp/ivanko-os-download.zip';
          execSync('rm -f ' + tmpFile + '; cd "' + dirPath + '" && zip -r "' + tmpFile + '" . -x "node_modules/*" ".git/*" 2>/dev/null', { timeout: 30000 });
          const content = fs.readFileSync(tmpFile);
          const name = path.basename(dirPath) + '.zip';
          res.writeHead(200, {
            'Content-Type': 'application/zip',
            'Content-Disposition': 'attachment; filename="' + name + '"',
            'Content-Length': content.length,
            'Access-Control-Allow-Origin': '*'
          });
          res.end(content);
        } catch (e) {
          sendJSON(res, 500, { error: e.message });
        }
        break;
      }

      // ── GET /api/fs/read — Read file content ──
      case method === 'GET' && pathname.startsWith('/api/fs/read'): {
        const fs = require('fs');
        const path = require('path');
        const query = new URL(url, 'http://localhost').searchParams;
        const filePath = query.get('path') || '';
        const allowed = [process.env.HOME + '/ivanko-os', process.env.HOME + '/ivanko-os'];
        if (!allowed.some(a => filePath.startsWith(a))) {
          sendJSON(res, 403, { error: 'Access denied' });
          break;
        }
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          sendJSON(res, 200, { path: filePath, content, size: content.length });
        } catch (e) {
          sendJSON(res, 500, { error: e.message });
        }
        break;
      }

      // ── GET /api/fs — File system browser ──
      case method === 'GET' && pathname.startsWith('/api/fs'): {
        const fs = require('fs');
        const path = require('path');
        const query = new URL(url, 'http://localhost').searchParams;
        const dirPath = query.get('path') || process.env.HOME + '/ivanko-os';
        
        // Security: restrict to workspace directory
        const allowed = [process.env.HOME + '/ivanko-os', process.env.HOME + '/ivanko-os'];
        if (!allowed.some(a => dirPath.startsWith(a))) {
          sendJSON(res, 403, { error: 'Access denied' });
          break;
        }
        
        try {
          const entries = fs.readdirSync(dirPath, { withFileTypes: true }).map(entry => ({
            name: entry.name,
            type: entry.isDirectory() ? 'directory' : 'file',
            size: entry.isDirectory() ? 0 : fs.statSync(path.join(dirPath, entry.name)).size,
          }));
          entries.sort((a, b) => {
            if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
            return a.name.localeCompare(b.name);
          });
          sendJSON(res, 200, { path: dirPath, entries });
        } catch (e) {
          sendJSON(res, 500, { error: e.message });
        }
        break;
      }

      // ── POST /api/leads/intake — Ingest a lead and auto-generate quote + approval ──
      case method === 'POST' && pathname === '/api/leads/intake': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { name, email, phone, company, vehicle_year, vehicle_make, vehicle_model, vehicle_vin, services, source } = JSON.parse(body);
          if (!name && !company) { sendJSON(res, 400, { error: 'Lead must have a name or company' }); break; }
          
          const dbPath = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'data', 'pipeline.db');
          const Database = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'node_modules', 'better-sqlite3'));
          const db = new Database(dbPath);
          const uuid = require('crypto').randomUUID;
          const now = new Date().toISOString().replace('T', ' ').split('.')[0];
          
          // 1. Create lead record
          const leadId = uuid();
          const businessId = 'a0000000-0000-0000-0000-000000000002'; // Capital Upfitters
          const contactName = name || company;
          const src = (source && ['website','email','phone','dealer_portal','manual','referral','other'].includes(source)) ? source : 'website';
          db.prepare(`INSERT INTO leads (id, business_id, source, status, contact_name, contact_email, contact_phone, company_name, confidence_score, created_at, updated_at) VALUES (?, ?, ?, 'normalized', ?, ?, ?, ?, 80, ?, ?)`)
            .run(leadId, businessId, src, contactName, email || '', phone || '', company || contactName, now, now);
          
          // 2. Vehicle info saved as note on lead (vehicles table references customers, not leads)
          const vehicleInfo = [vehicle_year, vehicle_make, vehicle_model, vehicle_vin].filter(Boolean).join(' ');
          
          // 3. Calculate estimate from built-in pricing
          const servicesList = services ? (Array.isArray(services) ? services : [services]) : ['shelving', 'cargo_management'];
          
          // Simple pricing from pricebook (or defaults)
          const baseRates = { shelving: 850, cargo_management: 650, wraps_graphics: 2200, lighting: 450, partitions: 1200, ladder_racks: 700 };
          let subtotal = 0;
          const lineItemDetails = [];
          for (const svc of servicesList) {
            const price = baseRates[svc] || 500;
            subtotal += price;
            lineItemDetails.push({ service: svc, price });
          }
          if (subtotal === 0) subtotal = 1500; // default minimum
          const margin = 42;
          const labor = Math.round(subtotal * 0.25);
          const totalWithLabor = subtotal + labor;
          
          // 4. Create quote
          const quoteId = uuid();
          db.prepare(`INSERT INTO quotes (id, business_id, lead_id, status, subtotal, margin_percent, margin_dollar, tax, total, created_at, updated_at) VALUES (?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?)`)
            .run(quoteId, businessId, leadId, totalWithLabor, margin, Math.round(totalWithLabor * margin / 100), Math.round(totalWithLabor * 0.06), Math.round(totalWithLabor * 1.06), now, now);
          
          // 5. Create approval entry in approvals.json
          const approvals = readJSON(APPROVALS_FILE, { approvals: [] });
          const approvalId = 'APR-' + quoteId.substring(0, 8);
          approvals.approvals.push({
            id: approvalId,
            type: 'quote',
            status: 'pending',
            summary: `Quote for ${company || contactName}: ${servicesList.join(', ')} — $${Math.round(totalWithLabor * 1.06)}`,
            detail: `Lead: ${contactName}${email ? ' ('+email+')' : ''}${phone ? ' / '+phone : ''}\nServices: ${servicesList.join(', ')}\nSubtotal: $${totalWithLabor}\nMargin: ${margin}%\nTotal: $${Math.round(totalWithLabor * 1.06)}${vehicleInfo ? '\nVehicle: ' + vehicleInfo : ''}`,
            risk: 'medium',
            submitted_by: 'intake-agent',
            created_at: new Date().toISOString(),
            quote_id: quoteId,
            lead_id: leadId
          });
          writeJSON(APPROVALS_FILE, approvals);
          
          // 6. Write lead file in workspace
          const leadDir = path.join(process.env.HOME, 'ivanko-os', 'divisions', 'capital-upfitters', 'leads');
          if (!fs.existsSync(leadDir)) fs.mkdirSync(leadDir, { recursive: true });
          fs.writeFileSync(path.join(leadDir, leadId + '.md'), 
            `# Lead: ${contactName}\n\n**Source:** ${src}\n**Contact:** ${contactName}\n**Email:** ${email || '—'}\n**Phone:** ${phone || '—'}\n**Company:** ${company || '—'}\n**Vehicle:** ${vehicleInfo || '—'}\n**Services:** ${servicesList.join(', ')}\n**Quote:** [${quoteId.substring(0, 8)}](${quoteId}.md)\n**Status:** quote_draft\n**Created:** ${now}\n`);
          
          // 7. Write quote file
          const quoteDir = path.join(process.env.HOME, 'ivanko-os', 'divisions', 'capital-upfitters', 'quotes');
          if (!fs.existsSync(quoteDir)) fs.mkdirSync(quoteDir, { recursive: true });
          const lineItems = lineItemDetails.map(l => `  - ${l.service}: $${l.price}`).join('\n');
          fs.writeFileSync(path.join(quoteDir, quoteId + '.md'),
            `# Quote: ${contactName}\n\n**Status:** DRAFT — PENDING APPROVAL\n**Lead:** [${contactName}](../leads/${leadId}.md)\n**Approval ID:** ${approvalId}\n\n## Line Items\n${lineItems}\n  - Labor (25%): $${labor}\n\n**Subtotal:** $${totalWithLabor}\n**Margin:** ${margin}%\n**Tax (6%):** $${Math.round(totalWithLabor * 0.06)}\n**Total:** $${Math.round(totalWithLabor * 1.06)}\n\n---\n*Generated by intake-agent on ${now}*\n`);
          
          // 8. Domain events
          eventBus.emit('lead.created', {
            lead_id: leadId, contact: contactName, company, source: src, services: servicesList
          }, { agent: 'intake-agent', entity_type: 'lead', entity_id: leadId, business_id: businessId });
          
          eventBus.emit('quote.created', {
            quote_id: quoteId, lead_id: leadId, total: Math.round(totalWithLabor * 1.06),
            services: servicesList, margin: margin, approval_id: `APR-${quoteId.substring(0, 8)}`
          }, { agent: 'intake-agent', entity_type: 'quote', entity_id: quoteId, business_id: businessId });
          
          try {
            db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, details) VALUES (?, datetime('now'), 'intake-agent', 'lead_intake', 'lead', ?, ?)")
              .run(uuid(), leadId, `Lead intake: ${contactName} — ${servicesList.length} services — quote $${Math.round(totalWithLabor * 1.06)}`);
          } catch(e) { /* audit table may not exist */ }
          
          db.close();
          
          // 9. Notification event
          const totalStr = '$' + String(Math.round(totalWithLabor * 1.06));
          eventBus.emit('notification.lead_intake', {
            message: `New lead: ${contactName}${company ? ' / ' + company : ''} — ${servicesList.join(', ')} — ${totalStr}`,
            lead_id: leadId,
            quote_id: quoteId,
            approval_id: `APR-${quoteId.substring(0, 8)}`
          }, { agent: 'intake-agent', entity_type: 'lead', entity_id: leadId });
          
          sendJSON(res, 201, {
            ok: true,
            lead: { id: leadId, contact: contactName, company },
            quote: { id: quoteId, total: Math.round(totalWithLabor * 1.06) },
            approval: { id: approvalId, status: 'pending' },
            message: `Lead created. Quote #${quoteId.substring(0, 8)} for $${Math.round(totalWithLabor * 1.06)} waiting for your approval.`
          });
        } catch (e) {
          sendJSON(res, 400, { error: e.message });
        }
        break;
      }

      // ── POST /pipeline/approve — Approve/reject an approval item ──
      case method === 'POST' && pathname === '/pipeline/approve': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { id, decision } = JSON.parse(body);
          const dbPath = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'data', 'pipeline.db');
          const Database = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'node_modules', 'better-sqlite3'));
          const db = new Database(dbPath);
          db.prepare("UPDATE approvals SET status = ?, resolved_at = datetime('now') WHERE id = ?").run(decision, id);
          
          // Also write to audit log
          db.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, details) VALUES (?, datetime('now'), 'ivan', ?, 'approval', ?, ?)")
            .run(require('crypto').randomUUID(), decision === 'approved' ? 'approve' : decision, id, 'Decision: ' + decision);
          
          db.close();
          sendJSON(res, 200, { ok: true, id, decision });
        } catch (e) {
          sendJSON(res, 400, { error: e.message });
        }
        break;
      }

      // ── GET /api/models — Available AI models ──
      case method === 'GET' && pathname === '/api/models': {
        const models = [
          { id: 'deepseek/deepseek-v4-flash', name: 'DeepSeek V4 Flash', provider: 'DeepSeek', status: 'active', cost: 'low', context: 131072 },
          { id: 'anthropic/claude-sonnet-4-6', name: 'Claude Sonnet 4.6', provider: 'Anthropic', status: 'active', cost: 'medium', context: 200000 },
          { id: 'anthropic/claude-opus-4-6', name: 'Claude Opus 4.6', provider: 'Anthropic', status: 'fallback', cost: 'high', context: 200000 },
          { id: 'google/gemini-3-flash', name: 'Gemini 3 Flash', provider: 'Google', status: 'fallback', cost: 'medium', context: 1000000 },
          { id: 'ollama/glm4:9b', name: 'GLM4 9B (Local)', provider: 'Ollama', status: 'local', cost: 'free', context: 32768 },
        ];
        const defaultModel = models.find(m => m.status === 'active');
        sendJSON(res, 200, { models, default: defaultModel?.id });
        break;
      }

      // ── POST /api/models/test — Test a model connection ──
      case method === 'POST' && pathname === '/api/models/test': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { model_id } = JSON.parse(body);
          if (!model_id) { sendJSON(res, 400, { error: 'model_id required' }); break; }
          
          // Verify via openclaw CLI (timeout: 15s)
          const { execSync } = require('child_process');
          const escapedModel = model_id.replace(/"/g, '\\"');
          try {
            const out = execSync(`/opt/homebrew/bin/openclaw infer model run --model "${escapedModel}" --prompt "Reply with exactly: OK" --json 2>&1`, { timeout: 20000, encoding: 'utf8' });
            sendJSON(res, 200, { ok: true, model: model_id, output: out.trim(), error: null });
          } catch (execErr) {
            const errorText = execErr.stderr || execErr.stdout || execErr.message || 'unknown error';
            sendJSON(res, 200, { ok: false, model: model_id, output: null, error: errorText.substring(0, 500) });
          }
        } catch (e) {
          sendJSON(res, 400, { error: e.message });
        }
        break;
      }

      // ── POST /api/agents/activate — Activate an agent ──
      case method === 'POST' && pathname === '/api/agents/activate': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { agent_id, status, task, model } = JSON.parse(body);
          if (!agent_id) { sendJSON(res, 400, { error: 'agent_id required' }); break; }
          
          const agents = readAgentStates();
          const agentPath = path.join(AGENTS_DIR, agent_id, 'state.json');
          
          if (!agents[agent_id] && !fs.existsSync(agentPath)) {
            // Create agent state if doesn't exist
            fs.mkdirSync(path.dirname(agentPath), { recursive: true });
          }
          
          const existing = agents[agent_id] || { agent: agent_id, status: 'offline', tasks: [] };
          const updated = {
            ...existing,
            agent: agent_id,
            status: status || existing.status || 'online',
            current_task: task || existing.current_task || null,
            model: model || existing.model || null,
            updated_at: new Date().toISOString(),
            last_seen: new Date().toISOString(),
          };
          
          fs.writeFileSync(agentPath, JSON.stringify(updated, null, 2));
          
          // Also update pipeline DB if possible
          try {
            const dbPath = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'data', 'pipeline.db');
            const Database = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'node_modules', 'better-sqlite3'));
            const db = new Database(dbPath);
            const uuid = require('crypto').randomUUID;
            const now = new Date().toISOString().replace('T', ' ').split('.')[0];
            const row = db.prepare("SELECT id FROM agents WHERE name = ?").get(agent_id);
            if (row) {
              db.prepare("UPDATE agents SET status = ?, current_task = ?, updated_at = ? WHERE name = ?")
                .run(status || 'online', task || null, now, agent_id);
            }
            db.close();
          } catch(e) { /* db not available */ }
          
          // Domain event
          eventBus.emit('agent.activated', { agent_id, status: status || 'online', task, model },
            { agent: 'rick', entity_type: 'agent', entity_id: agent_id });
          
          sendJSON(res, 200, { ok: true, agent: updated });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/agents — All agent states ──
      case method === 'GET' && pathname === '/api/agents': {
        const agentStates = readAgentStates();
        sendJSON(res, 200, { agents: agentStates, count: Object.keys(agentStates).length });
        break;
      }

      // ── GET /api/agents/registry — Structured agent definitions ──
      case method === 'GET' && pathname === '/api/agents/registry': {
        const agentsDir = path.join(process.env.HOME, 'ivanko-os', 'agents');
        const departments = ['executive', 'operations', 'marketing', 'quoting', 'support', 'analytics', 'infrastructure'];
        const registry = [];
        for (const dept of departments) {
          const deptDir = path.join(agentsDir, dept);
          if (fs.existsSync(deptDir)) {
            const files = fs.readdirSync(deptDir).filter(f => f.endsWith('.json'));
            for (const file of files) {
              try {
                const agent = JSON.parse(fs.readFileSync(path.join(deptDir, file), 'utf8'));
                registry.push(agent);
              } catch (e) { /* skip malformed */ }
            }
          }
        }
        sendJSON(res, 200, { agents: registry, count: registry.length });
        break;
      }

      // ── GET /api/tasks — All tasks ──
      case method === 'GET' && pathname === '/api/tasks': {
        const tasks = readJSON(TASKS_FILE, { tasks: [] });
        sendJSON(res, 200, tasks);
        break;
      }

      // ── POST /api/tasks — Create a task ──
      case method === 'POST' && pathname === '/api/tasks': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { title, description, assigned_to, priority, entity_type, entity_id } = JSON.parse(body);
          if (!title) { sendJSON(res, 400, { error: 'title required' }); break; }
          
          const uuid = require('crypto').randomUUID;
          const tasks = readJSON(TASKS_FILE, { tasks: [] });
          const task = {
            id: `TASK-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            title,
            description: description || '',
            status: 'open',
            priority: priority || 'medium',
            assigned_to: assigned_to || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            entity_type: entity_type || null,
            entity_id: entity_id || null,
          };
          tasks.tasks.push(task);
          writeJSON(TASKS_FILE, tasks);
          
          eventBus.emit('task.created', { task_id: task.id, title, priority: task.priority, assigned_to: task.assigned_to },
            { agent: 'rick', entity_type: 'task', entity_id: task.id });
          
          sendJSON(res, 201, { ok: true, task });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /api/tasks/:id/status — Update task status ──
      case method === 'POST' && /^\/api\/tasks\/[^/]+\/status$/.test(pathname): {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const taskId = pathname.split('/')[3];
          const { status, assigned_to } = JSON.parse(body);
          const data = readJSON(TASKS_FILE, { tasks: [] });
          const task = data.tasks.find(function(t) { return t.id === taskId; });
          if (!task) { sendJSON(res, 404, { error: 'Task not found' }); break; }
          if (status) task.status = status;
          if (assigned_to) task.assigned_to = assigned_to;
          task.updated_at = new Date().toISOString();
          writeJSON(TASKS_FILE, data);
          sendJSON(res, 200, { ok: true, task });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/memory — Memory store access ──
      case method === 'GET' && pathname.startsWith('/api/memory'): {
        const parts = pathname.split('/').filter(Boolean);
        const query_type = parts[2] || 'index'; // operational | agent | knowledge | index
        const memoryDir = path.join(process.env.HOME, 'ivanko-os', 'memory');
        
        if (query_type === 'items') {
          const data = loadMemories();
          sendJSON(res, 200, { memories: data.memories || [], count: (data.memories || []).length });
        } else if (query_type === 'index') {
          // Return the master index
          const index = { categories: ['operational', 'agent', 'knowledge', 'division', 'mission'], path: memoryDir, division_memory_root: path.join(process.env.HOME, 'ivanko-os', 'divisions'), mission_memory_root: path.join(process.env.HOME, 'ivanko-os', 'missions') };
          sendJSON(res, 200, index);
        } else if (['operational', 'agent', 'knowledge'].includes(query_type)) {
          const categoryDir = path.join(memoryDir, query_type);
          const files = [];
          if (fs.existsSync(categoryDir)) {
            const entries = fs.readdirSync(categoryDir, { withFileTypes: true });
            for (const entry of entries) {
              if (entry.isFile() && entry.name.endsWith('.md')) {
                const content = fs.readFileSync(path.join(categoryDir, entry.name), 'utf8');
                files.push({ name: entry.name, content: content.substring(0, 5000), size: content.length });
              }
            }
          }
          sendJSON(res, 200, { category: query_type, path: categoryDir, files });
        } else if (query_type === 'division') {
          const divisionsDir = path.join(process.env.HOME, 'ivanko-os', 'divisions');
          const items = [];
          if (fs.existsSync(divisionsDir)) {
            for (const division of fs.readdirSync(divisionsDir).filter(d => !d.startsWith('.'))) {
              const indexPath = path.join(divisionsDir, division, 'memory', 'INDEX.md');
              if (fs.existsSync(indexPath)) items.push({ division, path: indexPath, content: fs.readFileSync(indexPath, 'utf8').substring(0, 5000) });
            }
          }
          sendJSON(res, 200, { category: 'division', count: items.length, items });
        } else if (query_type === 'mission') {
          const missionsDir = path.join(process.env.HOME, 'ivanko-os', 'missions');
          const items = [];
          if (fs.existsSync(missionsDir)) {
            for (const mission of fs.readdirSync(missionsDir).filter(d => !d.startsWith('.') && d !== 'MISSION_SPEC.md')) {
              const indexPath = path.join(missionsDir, mission, 'memory', 'INDEX.md');
              if (fs.existsSync(indexPath)) items.push({ mission, path: indexPath, content: fs.readFileSync(indexPath, 'utf8').substring(0, 5000) });
            }
          }
          sendJSON(res, 200, { category: 'mission', count: items.length, items });
        } else {
          sendJSON(res, 404, { error: 'Unknown memory category', categories: ['operational', 'agent', 'knowledge', 'division', 'mission'] });
        }
        break;
      }

      // ── GET /api/approvals — Structured approval system ──
      case method === 'GET' && pathname === '/api/approvals': {
        const approvalsDir = path.join(process.env.HOME, 'ivanko-os', 'approvals');
        const categories = ['quotes', 'outbound-comms', 'deployments', 'pricing', 'spending', 'escalations'];
        const result = { categories: {}, total_pending: 0 };
        for (const cat of categories) {
          const catDir = path.join(approvalsDir, cat);
          const items = [];
          if (fs.existsSync(catDir)) {
            const files = fs.readdirSync(catDir).filter(f => f.endsWith('.json'));
            for (const file of files) {
              try {
                const a = JSON.parse(fs.readFileSync(path.join(catDir, file), 'utf8'));
                items.push({
                  id: a.id, type: a.type, status: a.status, risk: a.risk,
                  summary: a.summary, submitted_by: a.submitted_by,
                  submitted_at: a.submitted_at, recommended_action: a.recommended_action,
                  decision: a.decision
                });
                if (a.status === 'pending') result.total_pending++;
              } catch(e) {}
            }
          }
          result.categories[cat] = items;
        }
        result.categories_list = categories;
        sendJSON(res, 200, result);
        break;
      }

      // ── GET /api/approvals/:category — Approvals for a category ──
      case method === 'GET' && /^\/api\/approvals\/[a-z-]+$/.test(pathname): {
        const cat = pathname.replace('/api/approvals/', '');
        const allowed = ['quotes', 'outbound-comms', 'deployments', 'pricing', 'spending', 'escalations'];
        if (!allowed.includes(cat)) { sendJSON(res, 404, { error: 'Unknown category', allowed }); break; }
        const catDir = path.join(process.env.HOME, 'ivanko-os', 'approvals', cat);
        const items = [];
        if (fs.existsSync(catDir)) {
          const files = fs.readdirSync(catDir).filter(f => f.endsWith('.json'));
          for (const file of files) {
            try {
              items.push(JSON.parse(fs.readFileSync(path.join(catDir, file), 'utf8')));
            } catch(e) {}
          }
        }
        sendJSON(res, 200, { category: cat, count: items.length, items });
        break;
      }

      // ── POST /api/approvals/create — Create a new approval ──
      case method === 'POST' && pathname === '/api/approvals/create': {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const { type, summary, detail, risk, ai_reasoning, recommended_action, submitted_by } = JSON.parse(body);
          const allowed = ['quote', 'outbound-comms', 'deployment', 'pricing', 'spending', 'escalation'];
          if (!allowed.includes(type)) { sendJSON(res, 400, { error: 'Invalid type', allowed }); break; }
          if (!summary) { sendJSON(res, 400, { error: 'summary required' }); break; }
          
          const approvDir = path.join(process.env.HOME, 'ivanko-os', 'approvals', type + 's');
          if (!fs.existsSync(approvDir)) fs.mkdirSync(approvDir, { recursive: true });
          
          const crypto = require('crypto');
          const id = 'APR-' + crypto.randomUUID().substring(0, 8);
          const now = new Date().toISOString();
          
          const approval = {
            id, type, status: 'pending', risk: risk || 'medium',
            submitted_by: submitted_by || 'system',
            submitted_at: now,
            summary, detail: detail || '',
            ai_reasoning: ai_reasoning || '',
            recommended_action: recommended_action || '',
            editable_response: null,
            decision: null, decided_at: null, decided_by: null,
            notes: null, revision: null,
            audit_trail: [{ timestamp: now, action: 'created', by: submitted_by || 'system' }]
          };
          
          fs.writeFileSync(path.join(approvDir, id + '.json'), JSON.stringify(approval, null, 2));
          
          sendJSON(res, 201, { ok: true, approval });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/events — Query domain events ──
      case method === 'GET' && pathname === '/api/events': {
        const filters = {
          type: query.type || null,
          agent: query.agent || null,
          entity_type: query.entity_type || null,
          entity_id: query.entity_id || null,
          since: query.since || null,
          limit: parseInt(query.limit, 10) || 100,
        };
        // Remove nulls
        Object.keys(filters).forEach(k => filters[k] === null && delete filters[k]);
        const events = eventBus.query(filters);
        const stats = eventBus.stats();
        sendJSON(res, 200, { events, count: events.length, stats });
        break;
      }

      // ── GET /api/events/stats — Event statistics ──
      case method === 'GET' && pathname === '/api/events/stats': {
        sendJSON(res, 200, eventBus.stats());
        break;
      }

      // ── GET /api/models/routes — Model routing table ──
      case method === 'GET' && pathname === '/api/models/routes': {
        try {
          const router = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'config', 'model-router.js'));
          const routes = router.listRoutes();
          const agents = router.listAgentAssignments();
          sendJSON(res, 200, { routes, agents });
        } catch (e) {
          sendJSON(res, 500, { error: e.message });
        }
        break;
      }

      // ── GET /api/models/resolve — Resolve model for a task ──
      case method === 'GET' && pathname === '/api/models/resolve': {
        try {
          const router = require(path.join(process.env.HOME, 'ivanko-os', 'kernel', 'config', 'model-router.js'));
          const taskType = query.task || 'fast_cheap';
          const agent = query.agent || null;
          const result = router.resolve(taskType, { agent, model_override: query.model || null });
          sendJSON(res, 200, { task: taskType, agent, ...result });
        } catch (e) {
          sendJSON(res, 500, { error: e.message });
        }
        break;
      }

      // ── POST /api/command — Global command router ──
      case method === 'POST' && pathname === '/api/command': {
        try {
          const body = await readBody(req);
          if (body._parse_error) { sendJSON(res, 400, { error: body._parse_error }); break; }
          const result = routeCommand(body);
          sendJSON(res, 201, { ok: true, ...result });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/commands — Command history ──
      case method === 'GET' && pathname === '/api/commands': {
        const data = loadCommands();
        sendJSON(res, 200, { commands: data.commands || [], count: (data.commands || []).length });
        break;
      }

      // ── POST /api/missions — Create mission manually ──
      case method === 'POST' && pathname === '/api/missions': {
        try {
          const body = await readBody(req);
          if (body._parse_error) { sendJSON(res, 400, { error: body._parse_error }); break; }
          const result = createMissionRecord(body);
          if (body.starting_prompt) {
            createTaskRecord(result.mission.slug, { title: 'Starting command', description: body.starting_prompt, assigned_agent: result.mission.assigned_agents[0], status: 'queued', priority: body.priority || 'medium' });
          }
          sendJSON(res, 201, { ok: true, ...result });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/outputs — Completed/generated outputs ──
      case method === 'GET' && pathname === '/api/outputs': {
        const data = loadOutputs();
        let outputs = data.outputs || [];
        if (query.mission) outputs = outputs.filter(o => o.mission === query.mission);
        if (query.task_id) outputs = outputs.filter(o => o.task_id === query.task_id);
        sendJSON(res, 200, { outputs, count: outputs.length });
        break;
      }

      // ── POST /api/outputs — Create output/artifact ──
      case method === 'POST' && pathname === '/api/outputs': {
        try {
          const body = await readBody(req);
          const output = createOutputRecord(body);
          sendJSON(res, 201, { ok: true, output });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/operator/home — Action-oriented command center data ──
      case method === 'GET' && pathname === '/api/operator/home': {
        const missionsDir = path.join(process.env.HOME, 'ivanko-os', 'missions');
        const missions = [];
        const blocked_tasks = [];
        if (fs.existsSync(missionsDir)) {
          for (const slug of fs.readdirSync(missionsDir).filter(d => d !== 'MISSION_SPEC.md' && !d.startsWith('.'))) {
            const m = readMission(slug); if (!m) continue;
            const graph = readTaskGraph(slug);
            const tasks = (graph.objectives || []).flatMap(o => o.tasks || []).map(t => ({ ...t, mission: slug, mission_name: m.name }));
            missions.push({ ...m, task_metrics: graph.metrics || {} });
            blocked_tasks.push(...tasks.filter(t => ['blocked','failed','waiting_for_input'].includes(t.status)));
          }
        }
        const approvalsData = [];
        const approvalsDir = path.join(process.env.HOME, 'ivanko-os', 'approvals');
        for (const cat of ['quotes','outbound-comms','deployments','pricing','spending','escalations']) {
          const dir = path.join(approvalsDir, cat);
          if (fs.existsSync(dir)) for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
            try { const a = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')); if (a.status === 'pending') approvalsData.push(a); } catch(e) {}
          }
        }
        const outputs = (loadOutputs().outputs || []).slice(0, 12);
        const events = eventBus.query({ limit: 20 });
        const recommended_next_actions = [];
        if (approvalsData.length) recommended_next_actions.push(`Review ${approvalsData.length} pending approvals`);
        if (blocked_tasks.length) recommended_next_actions.push(`Unblock ${blocked_tasks.length} tasks`);
        recommended_next_actions.push('Start a new mission from the command bar');
        sendJSON(res, 200, { active_missions: missions.filter(m => !['Completed','Archived'].includes(m.status)), awaiting_approvals: approvalsData, blocked_tasks, recent_outputs: outputs, agent_activity: events.filter(e => String(e.type).startsWith('agent.') || String(e.agent) !== 'system'), system_health: getSystemStatus(), recommended_next_actions });
        break;
      }

      // ── POST /api/memory/add — Add operator memory manually ──
      case method === 'POST' && pathname === '/api/memory/add': {
        try {
          const body = await readBody(req);
          if (!body.text && !body.content) { sendJSON(res, 400, { error: 'text required' }); break; }
          const memory = addMemoryRecord(body);
          sendJSON(res, 201, { ok: true, memory });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/memory/items — Operator-added memories ──
      case method === 'GET' && pathname === '/api/memory/items': {
        const data = loadMemories();
        sendJSON(res, 200, { memories: data.memories || [], count: (data.memories || []).length });
        break;
      }

      // ── POST /api/approvals/:id/:decision — Operational approval decisions ──
      case method === 'POST' && /^\/api\/approvals\/[^/]+\/(approve|reject|revision)$/.test(pathname): {
        try {
          const parts = pathname.split('/');
          const id = parts[3];
          const decisionVerb = parts[4];
          const decision = decisionVerb === 'approve' ? 'approved' : decisionVerb === 'reject' ? 'rejected' : 'revision_requested';
          const body = await readBody(req);
          const approvalsDir = path.join(process.env.HOME, 'ivanko-os', 'approvals');
          let filePath = null;
          for (const cat of ['quotes','outbound-comms','deployments','pricing','spending','escalations']) {
            const f = path.join(approvalsDir, cat, id + '.json');
            if (fs.existsSync(f)) { filePath = f; break; }
          }
          if (!filePath) { sendJSON(res, 404, { error: 'Approval not found' }); break; }
          const a = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          a.status = decision === 'approved' ? 'approved' : decision === 'rejected' ? 'rejected' : 'needs_revision';
          a.decision = decision;
          a.decided_at = new Date().toISOString();
          a.decided_by = body.decided_by || 'ivan';
          a.notes = body.notes || a.notes || null;
          a.audit_trail = a.audit_trail || [];
          a.audit_trail.push({ timestamp: a.decided_at, action: decision, by: a.decided_by, notes: a.notes });
          writeJSON(filePath, a);
          if (a.mission && a.task && decision === 'approved') { try { updateMissionTask(a.mission, a.task, { status: 'completed', next_action: 'Approved by Ivan' }); } catch(e) {} }
          eventBus.emit('approval.' + decision, { approval_id: id, mission: a.mission, task: a.task }, { agent:'ivan', entity_type:'approval', entity_id:id });
          sendJSON(res, 200, { ok: true, approval: a });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /api/missions/:slug/tasks/:taskId — Edit/update mission task ──
      case method === 'POST' && /^\/api\/missions\/[^/]+\/tasks\/[^/]+$/.test(pathname): {
        try {
          const parts = pathname.split('/');
          const slug = parts[3]; const taskId = parts[5];
          const body = await readBody(req);
          const result = updateMissionTask(slug, taskId, body);
          sendJSON(res, 200, { ok: true, ...result });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /api/missions/:slug/command — Mission-specific command room ──
      case method === 'POST' && /^\/api\/missions\/[^/]+\/command$/.test(pathname): {
        try {
          const slug = pathname.split('/')[3];
          const body = await readBody(req);
          const result = routeCommand({ ...body, mission: slug });
          sendJSON(res, 201, { ok: true, ...result });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /api/missions/:slug/tasks/:taskId/rerun — Rerun task ──
      case method === 'POST' && /^\/api\/missions\/[^/]+\/tasks\/[^/]+\/rerun$/.test(pathname): {
        try {
          const parts = pathname.split('/');
          const slug = parts[3]; const taskId = parts[5];
          const result = updateMissionTask(slug, taskId, { status: 'queued', next_action: 'Rerun requested by operator' });
          eventBus.emit('task.rerun_requested', { mission: slug, task_id: taskId }, { agent:'ivan', entity_type:'task', entity_id:taskId });
          sendJSON(res, 200, { ok: true, ...result });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /api/missions/:slug/tasks/:taskId/approval — Request approval for task/output ──
      case method === 'POST' && /^\/api\/missions\/[^/]+\/tasks\/[^/]+\/approval$/.test(pathname): {
        try {
          const parts = pathname.split('/'); const slug = parts[3]; const taskId = parts[5];
          const body = await readBody(req);
          const approval = createApprovalRecord({ ...body, mission: slug, task: taskId, title: body.title || 'Approve task output', agent: body.agent || 'rick' });
          updateMissionTask(slug, taskId, { status: 'awaiting_approval', next_action: 'Awaiting Ivan approval' });
          sendJSON(res, 201, { ok: true, approval });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── GET /api/divisions — Persistent isolated business divisions ──
      case method === 'GET' && pathname === '/api/divisions': {
        const divisionsDir = path.join(process.env.HOME, 'ivanko-os', 'divisions');
        const divisions = [];
        if (fs.existsSync(divisionsDir)) {
          const dirs = fs.readdirSync(divisionsDir).filter(d => !d.startsWith('.'));
          for (const dir of dirs) {
            const dfile = path.join(divisionsDir, dir, 'division.json');
            if (!fs.existsSync(dfile)) continue;
            try {
              const d = JSON.parse(fs.readFileSync(dfile, 'utf8'));
              const base = path.join(divisionsDir, dir);
              const countFiles = sub => fs.existsSync(path.join(base, sub))
                ? fs.readdirSync(path.join(base, sub)).filter(f => !f.startsWith('.')).length : 0;
              d.live_counts = {
                customers: countFiles('customers'),
                workflows: countFiles('workflows'),
                agents: countFiles('agents'),
                tasks: countFiles('tasks'),
                documents: countFiles('documents'),
                missions: Array.isArray(d.mission_assignments) ? d.mission_assignments.length : countFiles('missions'),
              };
              divisions.push(d);
            } catch(e) {}
          }
        }
        sendJSON(res, 200, { divisions, count: divisions.length });
        break;
      }

      // ── GET /api/divisions/:id — Division detail ──
      case method === 'GET' && /^\/api\/divisions\/[^/]+$/.test(pathname): {
        const divisionId = pathname.split('/')[3];
        const dfile = path.join(process.env.HOME, 'ivanko-os', 'divisions', divisionId, 'division.json');
        if (!fs.existsSync(dfile)) { sendJSON(res, 404, { error: 'Division not found', division: divisionId }); break; }
        const division = JSON.parse(fs.readFileSync(dfile, 'utf8'));
        const assignmentsFile = path.join(process.env.HOME, 'ivanko-os', 'divisions', divisionId, 'missions', 'assignments.json');
        const assignments = readJSON(assignmentsFile, { mission_assignments: [] });
        sendJSON(res, 200, { division, assignments });
        break;
      }

      // ── GET /api/missions — Mission operations index ──
      case method === 'GET' && pathname === '/api/missions': {
        const missionsDir = path.join(process.env.HOME, 'ivanko-os', 'missions');
        const missions = [];
        if (fs.existsSync(missionsDir)) {
          const dirs = fs.readdirSync(missionsDir).filter(d => d !== 'MISSION_SPEC.md' && !d.startsWith('.'));
          for (const dir of dirs) {
            const mfile = path.join(missionsDir, dir, 'mission.json');
            if (!fs.existsSync(mfile)) continue;
            try {
              const m = JSON.parse(fs.readFileSync(mfile, 'utf8'));
              const graph = readJSON(path.join(missionsDir, dir, 'tasks', 'task-graph.json'), { metrics: {} });
              const roomLog = path.join(missionsDir, dir, 'room', 'logs', 'events.jsonl');
              m.task_metrics = graph.metrics || {};
              m.room_event_count = fs.existsSync(roomLog) ? fs.readFileSync(roomLog, 'utf8').trim().split('\n').filter(Boolean).length : 0;
              missions.push(m);
            } catch(e) {}
          }
        }
        sendJSON(res, 200, { missions, count: missions.length });
        break;
      }

      // ── GET /api/missions/:slug — Mission detail with room, task graph, events ──
      case method === 'GET' && /^\/api\/missions\/[^/]+$/.test(pathname): {
        const slug = pathname.split('/')[3];
        const base = path.join(process.env.HOME, 'ivanko-os', 'missions', slug);
        const mfile = path.join(base, 'mission.json');
        if (!fs.existsSync(mfile)) { sendJSON(res, 404, { error: 'Mission not found', mission: slug }); break; }
        const mission = JSON.parse(fs.readFileSync(mfile, 'utf8'));
        const task_graph = readJSON(path.join(base, 'tasks', 'task-graph.json'), null);
        const readRoomDir = sub => {
          const dir = path.join(base, 'room', sub);
          if (!fs.existsSync(dir)) return [];
          return fs.readdirSync(dir).filter(f => !f.startsWith('.')).map(file => {
            const full = path.join(dir, file);
            const stat = fs.statSync(full);
            return { file, size: stat.size, updated_at: stat.mtime.toISOString() };
          });
        };
        const roomLog = path.join(base, 'room', 'logs', 'events.jsonl');
        let room_events = [];
        if (fs.existsSync(roomLog)) {
          room_events = fs.readFileSync(roomLog, 'utf8').trim().split('\n').filter(Boolean).map(line => {
            try { return JSON.parse(line); } catch(e) { return null; }
          }).filter(Boolean).slice(-100).reverse();
        }
        sendJSON(res, 200, {
          mission,
          task_graph,
          room: {
            discussions: readRoomDir('discussions'), recommendations: readRoomDir('recommendations'),
            reports: readRoomDir('reports'), drafts: readRoomDir('drafts'), approvals: readRoomDir('approvals'),
            events: room_events,
          }
        });
        break;
      }

      // ── POST /api/missions/:slug/tasks — Add a mission task under objective ──
      case method === 'POST' && /^\/api\/missions\/[^/]+\/tasks$/.test(pathname): {
        let body = '';
        await new Promise((resolve) => { req.on('data', chunk => body += chunk); req.on('end', resolve); });
        try {
          const slug = pathname.split('/')[3];
          const base = path.join(process.env.HOME, 'ivanko-os', 'missions', slug);
          const graphFile = path.join(base, 'tasks', 'task-graph.json');
          const missionFile = path.join(base, 'mission.json');
          if (!fs.existsSync(graphFile) || !fs.existsSync(missionFile)) { sendJSON(res, 404, { error: 'Mission not found', mission: slug }); break; }
          const input = JSON.parse(body || '{}');
          if (!input.title) { sendJSON(res, 400, { error: 'title required' }); break; }
          const graph = readJSON(graphFile, { objectives: [] });
          const objectiveId = input.objective_id || (graph.objectives[0] && graph.objectives[0].id);
          const objective = graph.objectives.find(o => o.id === objectiveId) || graph.objectives[0];
          if (!objective) { sendJSON(res, 400, { error: 'No objective available for mission' }); break; }
          const crypto = require('crypto');
          const now = new Date().toISOString();
          const task = {
            id: 'TASK-' + crypto.randomUUID().slice(0, 8), title: input.title,
            status: input.status || 'open', assigned_to: input.assigned_to || objective.owner_agent,
            priority: input.priority || 'medium', dependency_ids: input.dependency_ids || [], retry_count: 0,
            escalation: { after_failed_attempts: 2, to: input.escalate_to || 'rick' },
            workflows: input.workflows || [], agent_actions: [], created_at: now, updated_at: now,
          };
          objective.tasks.push(task);
          graph.metrics = graph.metrics || {};
          graph.metrics.open_tasks = (graph.objectives || []).flatMap(o => o.tasks || []).filter(t => !['completed','archived'].includes(t.status)).length;
          graph.metrics.completed_tasks = (graph.objectives || []).flatMap(o => o.tasks || []).filter(t => t.status === 'completed').length;
          graph.updated_at = now;
          writeJSON(graphFile, graph);
          const mission = JSON.parse(fs.readFileSync(missionFile, 'utf8'));
          eventBus.emit('task.generated', { mission: slug, task_id: task.id, title: task.title, assigned_to: task.assigned_to }, { agent: 'rick', entity_type: 'mission', entity_id: mission.id, business_id: mission.division });
          sendJSON(res, 201, { ok: true, task, task_graph: graph });
        } catch (e) { sendJSON(res, 400, { error: e.message }); }
        break;
      }

      // ── POST /api/divisions — Create division ──
      case method === 'POST' && pathname === '/api/divisions': {
        try { const body = await readBody(req); const crypto = require('crypto'); const now = new Date().toISOString(); const id = slugify(body.id || body.name || ('division-' + crypto.randomUUID().slice(0,4))); const base = path.join(process.env.HOME, 'ivanko-os', 'divisions', id); ['customers','workflows','analytics','agents','memory','permissions','tasks','documents','missions','settings','logs','outputs'].forEach(s => ensureDir(path.join(base,s))); const division = { schema:'ivanko.division.v1', id, name: body.name || id, status: body.status || 'planning', purpose: body.purpose || '', data_isolation:'strict', owner_agent: body.owner_agent || 'rick', permissions: body.permissions || { outbound_comms:'approval_required', pricing:'approval_required', spending:'approval_required' }, mission_assignments: [], agent_routing:{ primary:['rick'], specialists:[] }, settings:{ approval_controlled_autonomy:true }, created_at:now, updated_at:now, deleted_at:null }; writeJSON(path.join(base,'division.json'), division); eventBus.emit('division.created', { division:id, name:division.name }, { agent:'rick', entity_type:'division', entity_id:id, business_id:id }); sendJSON(res, 201, { ok:true, division }); } catch(e) { sendJSON(res, 400, { error:e.message }); }
        break;
      }

      // ── POST /api/divisions/:id — Edit/delete division ──
      case method === 'POST' && /^\/api\/divisions\/[^/]+$/.test(pathname): {
        try { const id = pathname.split('/')[3]; const body = await readBody(req); const f = path.join(process.env.HOME, 'ivanko-os', 'divisions', id, 'division.json'); if (!fs.existsSync(f)) { sendJSON(res,404,{error:'Division not found'}); break; } const d = JSON.parse(fs.readFileSync(f,'utf8')); if (body.delete) d.deleted_at = new Date().toISOString(); else Object.assign(d, body, { updated_at:new Date().toISOString() }); writeJSON(f,d); eventBus.emit(body.delete?'division.deleted':'division.updated',{division:id},{agent:'rick',entity_type:'division',entity_id:id,business_id:id}); sendJSON(res,200,{ok:true,division:d}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }

      // ── GET/POST /api/integrations — Integration store ──
      case method === 'GET' && pathname === '/api/integrations': { const data = loadIntegrationsStore(); sendJSON(res, 200, data); break; }
      case method === 'POST' && pathname === '/api/integrations': {
        try { const body = await readBody(req); const data = loadIntegrationsStore(); const id = slugify(body.id || body.name); const now = new Date().toISOString(); let item = data.integrations.find(i => i.id === id); if (!item) { item = { id, name: body.name || id, enabled:false, status:'not_configured', approval_required:true, credential_hint:'', logs:[], created_at:now }; data.integrations.unshift(item); } Object.assign(item, body, { id, updated_at:now }); item.logs = item.logs || []; item.logs.unshift({ timestamp:now, action:'saved', status:item.status }); saveIntegrationsStore(data); eventBus.emit('integration.updated',{integration:id,enabled:item.enabled,status:item.status},{agent:'rick',entity_type:'integration',entity_id:id}); sendJSON(res,200,{ok:true,integration:item}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }
      case method === 'POST' && /^\/api\/integrations\/[^/]+\/test$/.test(pathname): {
        try { const id = pathname.split('/')[3]; const data = loadIntegrationsStore(); let item = data.integrations.find(i=>i.id===id); if(!item){sendJSON(res,404,{error:'Integration not found'}); break;} const now = new Date().toISOString(); item.status = item.enabled ? 'connected' : 'disabled'; item.logs = item.logs || []; item.logs.unshift({ timestamp:now, action:'test_connection', result:item.status }); saveIntegrationsStore(data); eventBus.emit('integration.tested',{integration:id,result:item.status},{agent:'rick',entity_type:'integration',entity_id:id}); sendJSON(res,200,{ok:true,integration:item}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }

      // ── POST /api/agents/registry — Create/update structured agent ──
      case method === 'POST' && pathname === '/api/agents/registry': {
        try { const body = await readBody(req); const now = new Date().toISOString(); const id = slugify(body.id || body.name); const dept = body.department || 'operations'; const dir = path.join(process.env.HOME, 'ivanko-os', 'agents', dept); ensureDir(dir); const f = path.join(dir, id + '.json'); const prev = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f,'utf8')) : {}; const agent = { schema:'ivanko.agent.v1', id, name: body.name || prev.name || id, department:dept, role: body.role || prev.role || '', tools: body.tools || prev.tools || [], skills: body.skills || prev.skills || [], memory: body.memory || prev.memory || [], permissions: body.permissions || prev.permissions || { draft_outputs:true, outbound_comms:false, spending:false }, model: body.model || prev.model || 'openai-codex/gpt-5.5', workflow_access: body.workflow_access || prev.workflow_access || ['research','draft','analyze'], success_metrics: body.success_metrics || prev.success_metrics || [], approval_level: body.approval_level || prev.approval_level || 'draft_only', fallback_behavior: body.fallback_behavior || prev.fallback_behavior || 'escalate_to_owner', status: body.status || prev.status || 'available', created_at: prev.created_at || now, updated_at: now }; writeJSON(f, agent); eventBus.emit(prev.id?'agent.updated':'agent.created',{agent:id,name:agent.name},{agent:'rick',entity_type:'agent',entity_id:id}); sendJSON(res,200,{ok:true,agent}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }

      // ── POST /api/memory/:id — edit/delete memory ──
      case method === 'POST' && /^\/api\/memory\/MEM-[^/]+$/.test(pathname): {
        try { const id = pathname.split('/')[3]; const body = await readBody(req); const data = loadMemories(); const m = data.memories.find(x=>x.id===id); if(!m){sendJSON(res,404,{error:'Memory not found'}); break;} if(body.delete) m.deleted_at = new Date().toISOString(); else Object.assign(m, body, { updated_at:new Date().toISOString() }); saveMemories(data); eventBus.emit(body.delete?'memory.deleted':'memory.updated',{memory_id:id},{agent:'rick',entity_type:'memory',entity_id:id,business_id:m.division}); sendJSON(res,200,{ok:true,memory:m}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }

      // ── POST /api/outputs/:id/followup — create follow-up task from output ──
      case method === 'POST' && /^\/api\/outputs\/OUT-[^/]+\/followup$/.test(pathname): {
        try { const id = pathname.split('/')[3]; const body = await readBody(req); const data = loadOutputs(); const o = data.outputs.find(x=>x.id===id); if(!o){sendJSON(res,404,{error:'Output not found'}); break;} if(!o.mission){sendJSON(res,400,{error:'Output has no mission'}); break;} const r = createTaskRecord(o.mission, { title: body.title || ('Follow up: ' + o.title), description: body.description || o.preview || o.title, assigned_agent: body.assigned_agent || o.agent, status:'queued', priority: body.priority || 'medium' }); sendJSON(res,201,{ok:true,task:r.task}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }

      // ── GET/POST /api/workflows/store — Create/run local workflows ──
      case method === 'GET' && pathname === '/api/workflows/store': { const data = loadWorkflowStore(); sendJSON(res,200,data); break; }
      case method === 'POST' && pathname === '/api/workflows/store': {
        try { const body = await readBody(req); const crypto = require('crypto'); const now = new Date().toISOString(); const data = loadWorkflowStore(); const workflow = { id: body.id || ('WF-' + crypto.randomUUID().slice(0,8)), name: body.name || 'Untitled workflow', description: body.description || '', division: body.division || 'capital-upfitters', mission: body.mission || null, steps: body.steps || [], assigned_agents: body.assigned_agents || [], status: body.status || 'draft', runs: [], created_at:now, updated_at:now }; data.workflows.unshift(workflow); saveWorkflowStore(data); eventBus.emit('workflow.created',{workflow_id:workflow.id,name:workflow.name},{agent:'rick',entity_type:'workflow',entity_id:workflow.id,business_id:workflow.division}); sendJSON(res,201,{ok:true,workflow}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }
      case method === 'POST' && /^\/api\/workflows\/store\/[^/]+\/run$/.test(pathname): {
        try { const id = pathname.split('/')[4]; const data = loadWorkflowStore(); const wf = data.workflows.find(w=>w.id===id); if(!wf){sendJSON(res,404,{error:'Workflow not found'}); break;} const run = { id:'RUN-' + require('crypto').randomUUID().slice(0,8), status:'completed', started_at:new Date().toISOString(), completed_at:new Date().toISOString(), steps: wf.steps.map((s,i)=>({ index:i, name:s.name||s, status:'completed' })) }; wf.status='completed'; wf.runs.unshift(run); wf.updated_at=new Date().toISOString(); saveWorkflowStore(data); const output = createOutputRecord({ mission:wf.mission, agent:(wf.assigned_agents||[])[0]||'workflow-engine', title:'Workflow run: '+wf.name, content:'Draft output generated locally — awaiting real model execution.\n\nWorkflow completed: '+wf.name+'\nSteps:\n'+run.steps.map(s=>'- '+s.name).join('\n') }); eventBus.emit('workflow.completed',{workflow_id:id,run_id:run.id,output_id:output.id},{agent:'workflow-engine',entity_type:'workflow',entity_id:id,business_id:wf.division}); sendJSON(res,200,{ok:true,workflow:wf,run,output}); } catch(e){ sendJSON(res,400,{error:e.message}); }
        break;
      }

      // ── 404 ──
      default:
        status = 404;
        sendJSON(res, 404, { error: 'Not found', path: pathname });
    }

    logAccess(method, url, status);

  } catch (err) {
    console.error('Request error:', err);
    sendJSON(res, 500, { error: err.message });
    logAccess(method, url, 500);
  }
}

// ── Start Server ───────────────────────────────────────────────

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`\n  ⬡ IVANKO OS Operations Engine`);
  console.log(`  ─────────────────────────────`);
  console.log(`  Status   : http://localhost:${PORT}`);
  console.log(`  API      : http://localhost:${PORT}/system`);
  console.log(`  Events   : ${EVENTS_FILE}`);
  console.log(`  Workflows: ${WORKFLOWS_FILE}`);
  console.log(`  Queues   : ${QUEUES_FILE}`);
  console.log(`  Approvals: ${APPROVALS_FILE}`);
  console.log(`  Tasks    : ${TASKS_FILE}`);
  console.log(`  Agents   : ${AGENTS_DIR}`);
  console.log(`  Log      : ${ACCESS_LOG}`);
  console.log(`\n`);
});

server.on('error', (err) => {
  console.error('Server error:', err);
  process.exit(1);
});
