const API = localStorage.getItem('ivanko_api') || 'http://127.0.0.1:18891';
const state = {
  token: localStorage.getItem('ivanko_token') || null,
  user: JSON.parse(localStorage.getItem('ivanko_user') || 'null'),
  organization: JSON.parse(localStorage.getItem('ivanko_org') || 'null'),
  divisions: [], workspaces: [], commandCenters: [], missions: [], agents: [], tasks: [], leads: [], quotes: [], approvals: [], seoPages: [], blogPosts: [], socialPosts: [], activity: [], agentBuildProfiles: [], agentBuildSteps: [], reflections: [], openLoops: [], executionRuns: [], toolCalls: [], toolOutputs: [], schedules: [], scheduleRuns: [], budgets: [], budgetUsage: { rows: [], totals: [] }, budgetEvents: [], readiness: null, commandCenter: null, selectedQuoteId: null,
  selectedWorkspaceId: null,
  selectedCommandCenterId: null,
  selectedRunDetail: null,
  selectedToolCallDetail: null,
  selectedApprovalDetail: null,
  manualTab: 'build',
  draftProfileName: 'Active IVANKO OS sequence',
};

const ACTIVE_BUILD_STEPS = [
  ['10', 'Command Center UI wiring', 'Wired the existing web app to real DB-backed workspace, command center, mission, plan, execution, reflection, open-loop, message, approval, and history APIs.'],
  ['11', 'Mission run detail + approval/tool inspection UI', 'Added operator inspection for mission runs, approval context, and tool execution details.'],
  ['14', 'Cost/model usage + budget guardrails', 'Added DB-backed model usage recording, budget guardrails, soft/hard-limit events, override approvals, and budget UI.'],
  ['15', 'Real deployment/runbook + local service startup flow', 'Added local service manager, npm start/stop/status/restart scripts, local runbook, and startup smoke checks.'],
];

const manual = {
  activeSteps: ACTIVE_BUILD_STEPS,
  checklist: [
    'Local services bind to 127.0.0.1 by default.',
    'Dashboard stays local or behind trusted VPN/Tailscale.',
    'No outbound comms, quotes, spend, or destructive actions without Ivan approval.',
    'All visible dashboard data must come from API/database records.',
    'Every implementation step needs check/test/smoke evidence before being called complete.',
  ],
  roadmap: [
    ['Step 16+', 'Continue from the active IVANKO OS implementation sequence only.', 'Next steps must come from actual completed work or Ivan direction.'],
    ['Production hardening', 'Postgres/Supabase + RLS, backup/restore, monitoring, and VPN-only access.', 'Required before dealer/fleet/customer exposure.'],
    ['Capital Upfitters revenue loop', 'Lead intake → quote draft → approval → job tracking → invoice/revenue records.', 'Primary business-floor priority.'],
  ],
};

const manualStepSeed = ACTIVE_BUILD_STEPS.map(([step_number, title, manual_summary]) => ({
  step_number,
  title,
  manual_summary,
  ivanko_mapping: manual_summary,
  required_inputs: [],
  outputs: [`Step ${step_number} implementation record`, 'Verification evidence', 'Audit/event trail'],
  status: step_number === '15' ? 'verified' : 'implemented',
}));

const $ = (id) => document.getElementById(id);
const empty = () => document.getElementById('empty-template').content.cloneNode(true);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

async function api(path, options = {}) {
  const headers = { 'content-type': 'application/json', ...(options.headers || {}) };
  if (state.token && !headers.authorization) headers.authorization = `Bearer ${state.token}`;
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || `HTTP ${res.status}`);
  return data;
}

function activeOrgId() {
  return state.organization?.id || state.user?.organization_id;
}

function setSession({ token, user, organization }) {
  if (token) localStorage.setItem('ivanko_token', token);
  if (user) localStorage.setItem('ivanko_user', JSON.stringify(user));
  if (organization) localStorage.setItem('ivanko_org', JSON.stringify(organization));
  Object.assign(state, { token: token || state.token, user: user || state.user, organization: organization || state.organization });
  $('active-user').textContent = state.user ? `${state.user.name} / ${state.user.role}` : 'No active user';
}

function item(title, meta, badge) {
  const div = document.createElement('div');
  div.className = 'item';
  div.innerHTML = `${badge ? `<span class="badge">${badge}</span>` : ''}<strong>${title}</strong><small>${meta}</small>`;
  return div;
}

function inspectBlock(title, meta, body, badge = 'inspect', extraClass = '') {
  const div = document.createElement('article');
  div.className = `inspection-block ${extraClass}`.trim();
  div.innerHTML = `<span class="badge">${escapeHtml(badge)}</span><h4>${escapeHtml(title)}</h4><small>${escapeHtml(meta || '')}</small>${body ? `<pre>${escapeHtml(body)}</pre>` : ''}`;
  return div;
}

function fillSelect(select, rows, labelKey = 'name', allowBlank = false) {
  if (!select) return;
  select.innerHTML = `${allowBlank ? '<option value="">Unassigned</option>' : ''}${rows.map((row) => `<option value="${row.id}">${row[labelKey]}</option>`).join('')}`;
}

function activeWorkspaceId() {
  return $('command-workspace')?.value || state.selectedWorkspaceId || state.workspaces[0]?.id || null;
}

function activeCommandCenterId() {
  return $('command-center-select')?.value || state.selectedCommandCenterId || null;
}

function activeCommandMissionId() {
  return $('command-mission-select')?.value || $('workspace-mission')?.value || state.missions[0]?.id || null;
}

function taskCard(task) {
  const mission = state.missions.find((row) => row.id === task.mission_id);
  const agent = state.agents.find((row) => row.id === task.assigned_agent_id);
  const div = item(task.title, `${mission?.objective || 'No mission'} · ${agent?.name || 'unassigned'} · due ${task.due_at || 'unset'} · ${task.id}`, task.status);
  const actions = document.createElement('div');
  actions.className = 'item-actions';
  ['todo', 'in_progress', 'blocked', 'pending_approval', 'done'].forEach((status) => {
    const button = document.createElement('button');
    button.textContent = status.replace('_', ' ');
    button.dataset.action = 'update-task-status';
    button.dataset.taskId = task.id;
    button.dataset.status = status;
    actions.append(button);
  });
  div.append(actions);
  return div;
}

function renderCommandCenter() {
  const data = state.commandCenter;
  const metrics = $('ops-metrics');
  if (!metrics) return;
  const counts = data?.counts || {};
  metrics.innerHTML = [
    ['Sessions', counts.activeSessions || 0],
    ['Memory', counts.memoryItems || 0],
    ['Pending approvals', counts.pendingApprovals || 0],
    ['Tool calls 24h', counts.toolCalls24h || 0],
    ['Failed tools 24h', counts.failedToolCalls24h || 0],
    ['Cost 24h', `$${(((counts.costCents24h || 0) / 100)).toFixed(2)}`],
  ].map(([label, value]) => `<article><span>${value}</span><small>${label}</small></article>`).join('');

  const sessions = $('ops-sessions'); sessions.innerHTML = '';
  if (!data?.activeSessions?.length) sessions.append(empty());
  data?.activeSessions?.forEach((row) => sessions.append(item(row.objective, `${row.channel} · ${row.status} · ${row.updated_at}`, 'session')));

  const tools = $('ops-tools'); tools.innerHTML = '';
  if (!data?.recentToolCalls?.length) tools.append(empty());
  data?.recentToolCalls?.forEach((row) => tools.append(item(row.tool_name, `${row.danger_level} · ${row.status} · approval ${row.approval_id || 'none'}`, 'tool')));

  const memory = $('ops-memory'); memory.innerHTML = '';
  if (!data?.memoryByScope?.length) memory.append(empty());
  data?.memoryByScope?.forEach((row) => memory.append(item(`${row.scope} / ${row.category}`, `${row.count} active item(s)`, 'memory')));

  const checks = $('ops-checks'); checks.innerHTML = '';
  if (!data?.recentChecks?.length) checks.append(empty());
  data?.recentChecks?.forEach((row) => checks.append(item(row.check_type, `${row.status} · ${row.summary} · ${row.created_at}`, row.status)));
}

function renderMissionCommand() {
  const workspaceSelect = $('command-workspace');
  if (!workspaceSelect) return;
  const previousWorkspace = state.selectedWorkspaceId || workspaceSelect.value;
  fillSelect(workspaceSelect, state.workspaces);
  if (previousWorkspace && state.workspaces.some((row) => row.id === previousWorkspace)) workspaceSelect.value = previousWorkspace;
  state.selectedWorkspaceId = workspaceSelect.value || state.workspaces[0]?.id || null;

  const centersForWorkspace = state.commandCenters.filter((center) => !state.selectedWorkspaceId || center.workspace_id === state.selectedWorkspaceId);
  const centerSelect = $('command-center-select');
  const previousCenter = state.selectedCommandCenterId || centerSelect?.value;
  fillSelect(centerSelect, centersForWorkspace, 'name', true);
  if (previousCenter && centersForWorkspace.some((row) => row.id === previousCenter)) centerSelect.value = previousCenter;
  state.selectedCommandCenterId = centerSelect?.value || null;

  const missionsForWorkspace = state.missions.filter((mission) => !state.selectedWorkspaceId || mission.workspace_id === state.selectedWorkspaceId || !mission.workspace_id);
  fillSelect($('command-mission-select'), missionsForWorkspace.map((mission) => ({ ...mission, label: mission.title || mission.objective })), 'label', true);

  const workspaceList = $('workspace-list'); workspaceList.innerHTML = '';
  if (!state.workspaces.length) workspaceList.append(empty());
  state.workspaces.forEach((workspace) => workspaceList.append(item(workspace.name, `${workspace.workspace_type} · ${workspace.status} · ${workspace.id}`, 'workspace')));

  const centerList = $('command-center-list'); centerList.innerHTML = '';
  if (!centersForWorkspace.length) centerList.append(empty());
  centersForWorkspace.forEach((center) => centerList.append(item(center.name, `${center.purpose || 'no purpose'} · ${center.id}`, 'center')));

  const runList = $('execution-run-list'); runList.innerHTML = '';
  if (!state.executionRuns.length) runList.append(empty());
  state.executionRuns.slice(0, 8).forEach((run) => {
    const card = item(run.mission_title || run.mission_id, `${run.status} · ${run.mode} · ${run.created_at}`, 'run');
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    actions.innerHTML = `<button data-action="inspect-execution-run" data-run-id="${run.id}">Inspect</button>`;
    card.append(actions);
    runList.append(card);
  });

  const loopBox = $('loop-reflection-list'); loopBox.innerHTML = '';
  const recentLoops = state.openLoops.filter((loop) => !state.selectedWorkspaceId || loop.workspace_id === state.selectedWorkspaceId).slice(0, 5);
  const recentReflections = state.reflections.filter((reflection) => !state.selectedWorkspaceId || reflection.workspace_id === state.selectedWorkspaceId).slice(0, 3);
  if (!recentLoops.length && !recentReflections.length) loopBox.append(empty());
  recentLoops.forEach((loop) => loopBox.append(item(loop.title, `${loop.status} · ${loop.priority} · ${loop.created_at}`, 'loop')));
  recentReflections.forEach((reflection) => loopBox.append(item(reflection.summary || 'Reflection', `${reflection.status} · ${reflection.workspace_name || reflection.workspace_id} · ${reflection.created_at}`, 'reflection')));
}

function renderRunInspector() {
  const box = $('run-detail');
  if (!box) return;
  box.innerHTML = '';
  const detail = state.selectedRunDetail;
  if (!detail) {
    box.append(empty());
    return;
  }
  box.append(inspectBlock('Execution run', `${detail.run.status} · ${detail.run.mode} · ${detail.run.created_at}`, JSON.stringify(detail.run, null, 2), 'run'));

  const stepsCol = workspaceColumn('Ordered steps', detail.steps || [], (step) => {
    const card = item(step.title, `${step.sequence} · ${step.step_type} · ${step.status} · task ${step.task_id || 'none'}`, 'step');
    if (step.status !== 'done') {
      const actions = document.createElement('div');
      actions.className = 'item-actions';
      actions.innerHTML = `<button data-action="update-execution-step-status" data-step-id="${step.id}" data-status="done">Mark done</button><button data-action="update-execution-step-status" data-step-id="${step.id}" data-status="blocked">Block</button>`;
      card.append(actions);
    }
    return card;
  });
  box.append(stepsCol);

  const toolsCol = workspaceColumn('Linked tool calls', detail.toolCalls || [], (call) => {
    const card = item(call.tool_name, `${call.danger_level} · ${call.status} · approval ${call.approval_id || 'none'} · ${call.id}`, 'tool');
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    actions.innerHTML = `<button data-action="inspect-tool-call" data-tool-call-id="${call.id}">Inspect tool</button>`;
    card.append(actions);
    return card;
  });
  box.append(toolsCol);

  const approvalCol = workspaceColumn('Linked approvals', detail.approvals || [], (approval) => {
    const card = item(approval.title, `${approval.status} · ${approval.risk_level} · ${approval.id}`, 'approval');
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    actions.innerHTML = `<button data-action="inspect-approval" data-approval-id="${approval.id}">Inspect approval</button>`;
    card.append(actions);
    return card;
  });
  box.append(approvalCol);

  if (state.selectedToolCallDetail) {
    box.append(inspectBlock(`Tool detail: ${state.selectedToolCallDetail.call.tool_name}`, `${state.selectedToolCallDetail.call.status} · ${state.selectedToolCallDetail.call.danger_level}`, JSON.stringify(state.selectedToolCallDetail, null, 2), 'tool detail'));
  }
  if (state.selectedApprovalDetail) {
    box.append(inspectBlock(`Approval detail: ${state.selectedApprovalDetail.approval.title}`, `${state.selectedApprovalDetail.approval.status} · ${state.selectedApprovalDetail.approval.risk_level}`, JSON.stringify(state.selectedApprovalDetail, null, 2), 'approval detail'));
  }
  const runToolIds = new Set((detail.toolCalls || []).map((call) => call.id));
  const outputs = state.toolOutputs.filter((output) => runToolIds.has(output.tool_call_id));
  const outputsCol = workspaceColumn('Tool outputs', outputs, (output) => inspectBlock(output.tool_name, `${output.source_type} · untrusted ${output.is_untrusted ? 'yes' : 'no'} · flags ${output.injection_flags_json}`, output.is_untrusted ? output.wrapped_content : output.raw_content, output.is_untrusted ? 'untrusted' : 'output', output.is_untrusted ? 'untrusted' : ''));
  box.append(outputsCol);
}

function renderReadiness() {
  const summary = $('readiness-summary');
  const board = $('readiness-board');
  if (!summary || !board) return;
  const data = state.readiness;
  if (!data) {
    summary.innerHTML = '';
    board.innerHTML = '';
    board.append(empty());
    return;
  }
  const blocked = data.checks.filter((check) => check.status === 'blocked').length;
  const attention = data.checks.filter((check) => check.status === 'attention').length;
  const ok = data.checks.filter((check) => check.status === 'ok').length;
  summary.innerHTML = [
    ['Overall', data.status, data.status],
    ['OK checks', ok, 'ok'],
    ['Needs attention', `${attention} / blocked ${blocked}`, blocked ? 'blocked' : attention ? 'attention' : 'ok'],
  ].map(([label, value, status]) => `<article class="${status}"><span>${value}</span><small>${label}</small></article>`).join('');
  board.innerHTML = '';
  board.append(
    workspaceColumn('Current readiness', data.checks, (check) => {
      const card = item(check.check_type, check.summary, check.status);
      card.classList.add(check.status);
      return card;
    }),
    workspaceColumn('Recent persisted checks', data.recentChecks || [], (check) => {
      const card = item(check.check_type, `${check.status} · ${check.summary} · ${check.created_at}`, check.status);
      card.classList.add(check.status);
      return card;
    }),
    workspaceColumn('Runtime counts', Object.entries(data.counts || {}), ([key, value]) => item(key, String(value), 'count')),
    workspaceColumn('Hardening notes', [
      ['Local bind', 'API defaults to 127.0.0.1 unless API_HOST/HOST is explicitly changed.'],
      ['CORS', 'Set CORS_ORIGIN before exposing beyond local development.'],
      ['Approval gates', 'Risky tools must keep approval_required=1.'],
      ['External content', 'Untrusted outputs stay wrapped and inspected as data.'],
    ], ([title, text]) => item(title, text, 'note')),
  );
}

function renderSchedules() {
  if (!$('schedule-list')) return;
  fillSelect($('schedule-workspace'), state.workspaces, 'name', true);
  const scheduleList = $('schedule-list'); scheduleList.innerHTML = '';
  if (!state.schedules.length) scheduleList.append(empty());
  state.schedules.forEach((schedule) => {
    const card = item(schedule.name, `${schedule.operation_type} · ${schedule.status} · every ${schedule.cadence_minutes}m · next ${schedule.next_run_at || 'unset'}`, 'schedule');
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    actions.innerHTML = `<button data-action="run-schedule-now" data-schedule-id="${schedule.id}">Run now</button><button data-action="pause-schedule" data-schedule-id="${schedule.id}">Pause</button><button data-action="resume-schedule" data-schedule-id="${schedule.id}">Resume</button>`;
    card.append(actions);
    scheduleList.append(card);
  });

  const runList = $('schedule-run-list'); runList.innerHTML = '';
  if (!state.scheduleRuns.length) runList.append(empty());
  state.scheduleRuns.slice(0, 12).forEach((run) => {
    const card = item(run.operation_name || run.operation_type, `${run.status} · ${run.summary} · ${run.completed_at || run.started_at}`, run.status);
    card.classList.add(run.status);
    runList.append(card);
  });

  const heartbeatList = $('heartbeat-signal-list'); heartbeatList.innerHTML = '';
  const heartbeatRuns = state.scheduleRuns.filter((run) => run.operation_type === 'heartbeat').slice(0, 5);
  if (!heartbeatRuns.length) heartbeatList.append(empty());
  heartbeatRuns.forEach((run) => heartbeatList.append(item(run.workspace_name || 'Global', run.summary, run.status)));

  const reflectionList = $('reflection-signal-list'); reflectionList.innerHTML = '';
  const reflectionRuns = state.scheduleRuns.filter((run) => run.operation_type === 'workspace_reflection').slice(0, 5);
  if (!reflectionRuns.length) reflectionList.append(empty());
  reflectionRuns.forEach((run) => reflectionList.append(item(run.workspace_name || 'All workspaces', run.summary, run.status)));
}

function money(cents) { return `$${(Number(cents || 0) / 100).toFixed(2)}`; }

function renderBudgets() {
  if (!$('budget-list')) return;
  fillSelect($('budget-workspace'), state.workspaces, 'name', true);
  fillSelect($('budget-mission'), state.missions.map((mission) => ({ ...mission, label: mission.title || mission.objective })), 'label', true);
  const budgetList = $('budget-list'); budgetList.innerHTML = '';
  if (!state.budgets.length) budgetList.append(empty());
  state.budgets.forEach((budget) => {
    const percent = budget.budget_cents ? Math.round((budget.current_cents || 0) * 100 / budget.budget_cents) : 0;
    const badge = percent >= budget.hard_limit_percent ? 'blocked' : percent >= budget.soft_limit_percent ? 'attention' : 'ok';
    const card = item(budget.name, `${budget.scope} · ${budget.period} · ${money(budget.current_cents)} / ${money(budget.budget_cents)} · ${percent}%`, badge);
    card.classList.add(badge);
    budgetList.append(card);
  });
  const totalList = $('usage-total-list'); totalList.innerHTML = '';
  if (!state.budgetUsage.totals?.length) totalList.append(empty());
  state.budgetUsage.totals?.forEach((row) => totalList.append(item(row.model, `${row.calls} call(s) · ${row.prompt_tokens} in / ${row.completion_tokens} out · ${money(row.cost_cents)}`, 'model')));
  const eventList = $('budget-event-list'); eventList.innerHTML = '';
  if (!state.budgetEvents.length) eventList.append(empty());
  state.budgetEvents.slice(0, 10).forEach((event) => {
    const card = item(event.guardrail_name || event.event_type, `${event.status} · ${event.message} · ${event.created_at}`, event.status);
    card.classList.add(event.status);
    eventList.append(card);
  });
  const usageList = $('usage-row-list'); usageList.innerHTML = '';
  if (!state.budgetUsage.rows?.length) usageList.append(empty());
  state.budgetUsage.rows?.slice(0, 10).forEach((row) => usageList.append(item(row.model, `${row.purpose || 'usage'} · ${money(row.cost_cents)} · ${row.created_at}`, 'usage')));
}

function render() {
  $('metric-divisions').textContent = state.divisions.length;
  $('metric-missions').textContent = state.missions.length;
  $('metric-leads').textContent = state.leads.length;
  $('metric-tasks').textContent = state.tasks.filter((task) => !['done', 'cancelled'].includes(task.status)).length;
  fillSelect($('mission-division'), state.divisions);
  fillSelect($('lead-division'), state.divisions);
  fillSelect($('task-division'), state.divisions);
  fillSelect($('task-mission'), state.missions, 'objective');
  fillSelect($('task-agent'), state.agents, 'name', true);
  fillSelect($('workspace-mission'), state.missions, 'objective');
  fillSelect($('workspace-agent'), state.agents, 'name');
  fillSelect($('quote-division'), state.divisions);
  fillSelect($('quote-lead'), state.leads.map((lead) => ({ ...lead, label: `${JSON.parse(lead.contact_json || '{}').name || 'Unnamed lead'} · ${lead.status}` })), 'label');
  fillSelect($('growth-division'), state.divisions);
  renderMissionCommand();

  const divisionList = $('division-list'); divisionList.innerHTML = '';
  if (!state.divisions.length) divisionList.append(empty());
  state.divisions.forEach((d) => divisionList.append(item(d.name, `${d.website || 'No website'} · ${d.status} · ${d.id}`, 'division')));

  const missionList = $('mission-list'); missionList.innerHTML = '';
  if (!state.missions.length) missionList.append(empty());
  state.missions.forEach((m) => missionList.append(item(m.objective, `${m.status} · due ${m.due_at || 'unset'} · ${m.id}`, 'mission')));

  const taskBoard = $('task-board'); taskBoard.innerHTML = '';
  ['todo', 'in_progress', 'blocked', 'pending_approval'].forEach((status) => {
    const column = document.createElement('section');
    column.className = 'column';
    column.innerHTML = `<h3>${status.replace('_', ' ')}</h3>`;
    const tasks = state.tasks.filter((task) => task.status === status);
    if (!tasks.length) column.append(empty());
    tasks.forEach((task) => column.append(taskCard(task)));
    taskBoard.append(column);
  });

  const leadList = $('lead-list'); leadList.innerHTML = '';
  if (!state.leads.length) leadList.append(empty());
  state.leads.forEach((lead) => {
    const contact = JSON.parse(lead.contact_json || '{}');
    leadList.append(item(contact.name || 'Unnamed lead', `${lead.source} · ${lead.status} · confidence ${lead.confidence_score}% · ${lead.id}`, 'lead'));
  });

  const quoteList = $('quote-list'); quoteList.innerHTML = '';
  if (!state.quotes.length) quoteList.append(empty());
  state.quotes.forEach((quote) => {
    const selected = state.selectedQuoteId === quote.id ? 'selected quote' : 'quote';
    const card = item(`Quote ${quote.id}`, `${quote.status} · total $${(quote.total_cents / 100).toFixed(2)} · margin ${quote.margin_percent || 'unset'} · lead ${quote.lead_id || 'none'}`, selected);
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    actions.innerHTML = `<button data-action="select-quote" data-quote-id="${quote.id}">Select</button><button data-action="send-quote-approval" data-quote-id="${quote.id}">Send approval</button>`;
    card.append(actions);
    quoteList.append(card);
  });

  const approvalList = $('approval-list'); approvalList.innerHTML = '';
  if (!state.approvals.length) approvalList.append(empty());
  state.approvals.forEach((approval) => {
    const card = item(approval.title, `${approval.type} · ${approval.risk_level} risk · ${approval.created_at}`, approval.status);
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    actions.innerHTML = `<button data-action="decide-approval" data-approval-id="${approval.id}" data-decision="approve">Approve</button><button data-action="decide-approval" data-approval-id="${approval.id}" data-decision="revise">Revise</button><button data-action="decide-approval" data-approval-id="${approval.id}" data-decision="reject">Reject</button>`;
    card.append(actions);
    approvalList.append(card);
  });

  const growthBoard = $('growth-board'); growthBoard.innerHTML = '';
  growthBoard.append(
    workspaceColumn('SEO pages', state.seoPages, (page) => item(page.title, `${page.page_type} · ${page.status} · ${page.target_keyword || 'no keyword'} · ${page.id}`, 'seo')),
    workspaceColumn('Blog plans', state.blogPosts, (post) => item(post.title, `${post.status} · ${post.slug} · ${post.id}`, 'blog')),
    workspaceColumn('Social drafts', state.socialPosts, (post) => item(post.channel, `${post.status} · ${post.scheduled_for || 'unscheduled'} · ${post.id}`, 'social')),
  );

  const activityList = $('activity-list'); activityList.innerHTML = '';
  if (!state.activity.length) activityList.append(empty());
  state.activity.forEach((event) => activityList.append(item(event.message, `${event.event_type} · ${event.actor_type}:${event.actor_id || 'system'} · ${event.created_at}`, event.entity_type || 'event')));
  renderCommandCenter();
  renderRunInspector();
  renderReadiness();
  renderSchedules();
  renderBudgets();
  renderAgentBuilder();
}

async function refresh() {
  try {
    const org = activeOrgId();
    $('api-status').textContent = 'API online';
    document.querySelector('.pulse').className = 'pulse ok';
    await api('/health');
    if (!org || !state.token) { render(); return; }
    [state.divisions, state.workspaces, state.commandCenters, state.missions, state.agents, state.tasks, state.leads, state.quotes, state.approvals, state.seoPages, state.blogPosts, state.socialPosts, state.agentBuildProfiles, state.agentBuildSteps, state.reflections, state.openLoops, state.executionRuns, state.toolCalls, state.toolOutputs, state.schedules, state.scheduleRuns, state.budgets, state.budgetUsage, state.budgetEvents, state.readiness, state.commandCenter, state.activity] = await Promise.all([
      api('/api/divisions'),
      api('/api/workspaces'),
      api('/api/command-centers'),
      api('/api/missions'),
      api('/api/agents'),
      api('/api/tasks'),
      api('/api/leads'),
      api('/api/quotes'),
      api('/api/approvals?status=pending'),
      api('/api/seo/pages'),
      api('/api/content/blog-posts'),
      api('/api/content/social-posts'),
      api('/api/agent-builder/profiles'),
      api('/api/agent-builder/steps'),
      api('/api/reflections'),
      api('/api/open-loops'),
      api('/api/mission-execution-runs'),
      api('/api/tool-calls'),
      api('/api/tool-outputs'),
      api('/api/schedules'),
      api('/api/schedule-runs'),
      api('/api/budgets'),
      api('/api/budgets/usage'),
      api('/api/budget-events'),
      api('/api/readiness'),
      api('/api/command-center'),
      api('/api/activity'),
    ]);
    render();
  } catch (error) {
    $('api-status').textContent = 'API offline or blocked';
    $('api-detail').textContent = error.message;
    document.querySelector('.pulse').className = 'pulse bad';
  }
}

async function bootstrapOwner() {
  const organizationName = $('org-name').value;
  const payload = {
    email: $('owner-email').value,
    password: $('owner-password').value,
    name: $('owner-name').value,
    organizationName,
    organizationSlug: organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  };
  const result = await api('/api/auth/bootstrap-owner', { method: 'POST', body: JSON.stringify(payload) });
  setSession({ user: result.user, organization: result.organization });
  await login();
}

async function login() {
  const result = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: $('owner-email').value, password: $('owner-password').value }) });
  setSession({ token: result.token, user: result.user });
  await refresh();
}

async function createDivision() {
  const org = activeOrgId();
  if (!org) throw new Error('Bootstrap/login first');
  await api('/api/divisions', { method: 'POST', body: JSON.stringify({ name: $('division-name').value, slug: $('division-slug').value, brand: $('division-brand').value, website: $('division-website').value }) });
  await refresh();
}

async function createMission() {
  const org = activeOrgId();
  if (!org || !$('mission-division').value) throw new Error('Create a division first');
  await api('/api/missions', { method: 'POST', body: JSON.stringify({ division_id: $('mission-division').value, objective: $('mission-objective').value, due_at: $('mission-due').value || null }) });
  await refresh();
}

async function createWorkspace() {
  if (!activeOrgId()) throw new Error('Bootstrap/login first');
  const workspace = await api('/api/workspaces', {
    method: 'POST',
    body: JSON.stringify({
      name: $('workspace-name').value,
      slug: $('workspace-slug').value,
      workspace_type: $('workspace-type').value,
      description: 'Created from Mission Control command wiring UI.',
    }),
  });
  state.selectedWorkspaceId = workspace.id;
  await refresh();
}

async function createCommandCenter() {
  const workspaceId = activeWorkspaceId();
  if (!workspaceId) throw new Error('Create/select a workspace first');
  const center = await api('/api/command-centers', {
    method: 'POST',
    body: JSON.stringify({
      workspace_id: workspaceId,
      name: $('command-center-name').value,
      purpose: 'Real mission command center created from UI.',
      kpis: [],
      recurring_tasks: [],
      tools: [],
    }),
  });
  state.selectedCommandCenterId = center.id;
  await refresh();
}

async function createMissionFromGoal() {
  const workspaceId = activeWorkspaceId();
  if (!workspaceId) throw new Error('Create/select a workspace first');
  await api('/api/missions/from-goal', {
    method: 'POST',
    body: JSON.stringify({
      workspace_id: workspaceId,
      command_center_id: activeCommandCenterId() || null,
      goal: $('command-mission-goal').value,
      priority: $('command-mission-priority').value,
      status: 'active',
    }),
  });
  await refresh();
}

async function generateMissionPlan() {
  const missionId = activeCommandMissionId();
  if (!missionId) throw new Error('Create/select a mission first');
  await api(`/api/missions/${missionId}/plan`, { method: 'POST', body: '{}' });
  await refresh();
}

async function runMissionExecution() {
  const missionId = activeCommandMissionId();
  if (!missionId) throw new Error('Create/select a mission first');
  await api(`/api/missions/${missionId}/execution-runs`, {
    method: 'POST',
    body: JSON.stringify({
      mode: 'execute_safe_tools',
      tool_call_requests: [{ tool_name: 'read_mission_context', danger_level: 'safe', args: { mission_id: missionId }, result_summary: 'Mission context read by UI-triggered safe execution loop.' }],
    }),
  });
  await refresh();
}

async function runWorkspaceReflection() {
  const workspaceId = activeWorkspaceId();
  if (!workspaceId) throw new Error('Create/select a workspace first');
  await api('/api/reflections/run', { method: 'POST', body: JSON.stringify({ workspace_id: workspaceId }) });
  await refresh();
}

async function runReadinessCheck() {
  state.readiness = await api('/api/readiness/run', { method: 'POST', body: '{}' });
  await refresh();
}

async function createSchedule() {
  if (!activeOrgId()) throw new Error('Bootstrap/login first');
  await api('/api/schedules', {
    method: 'POST',
    body: JSON.stringify({
      workspace_id: $('schedule-workspace').value || null,
      operation_type: $('schedule-operation-type').value,
      name: $('schedule-name').value,
      cadence_minutes: Number($('schedule-cadence').value || 30),
      status: 'active',
    }),
  });
  await refresh();
}

async function runSchedulerTick(force = false) {
  await api('/api/scheduler/tick', { method: 'POST', body: JSON.stringify({ force }) });
  await refresh();
}

async function runScheduleNow(event) {
  await api(`/api/schedules/${event.target.dataset.scheduleId}/run`, { method: 'POST', body: '{}' });
  await refresh();
}

async function pauseSchedule(event) {
  await api(`/api/schedules/${event.target.dataset.scheduleId}`, { method: 'PATCH', body: JSON.stringify({ status: 'paused' }) });
  await refresh();
}

async function resumeSchedule(event) {
  await api(`/api/schedules/${event.target.dataset.scheduleId}`, { method: 'PATCH', body: JSON.stringify({ status: 'active' }) });
  await refresh();
}

async function createBudget() {
  const scope = $('budget-scope').value;
  await api('/api/budgets', {
    method: 'POST',
    body: JSON.stringify({
      scope,
      workspace_id: scope === 'workspace' ? $('budget-workspace').value || null : null,
      mission_id: scope === 'mission' ? $('budget-mission').value || null : null,
      name: $('budget-name').value,
      period: $('budget-period').value,
      budget_cents: Number($('budget-cents').value || 0),
      soft_limit_percent: 80,
      hard_limit_percent: 100,
    }),
  });
  await refresh();
}

async function inspectExecutionRun(event) {
  state.selectedRunDetail = await api(`/api/mission-execution-runs/${event.target.dataset.runId}`);
  state.selectedToolCallDetail = null;
  state.selectedApprovalDetail = null;
  renderRunInspector();
}

async function inspectToolCall(event) {
  state.selectedToolCallDetail = await api(`/api/tool-calls/${event.target.dataset.toolCallId}`);
  renderRunInspector();
}

async function inspectApproval(event) {
  state.selectedApprovalDetail = await api(`/api/approvals/${event.target.dataset.approvalId}`);
  renderRunInspector();
}

async function updateExecutionStepStatus(event) {
  await api(`/api/mission-execution-steps/${event.target.dataset.stepId}/status`, { method: 'PATCH', body: JSON.stringify({ status: event.target.dataset.status }) });
  if (state.selectedRunDetail?.run?.id) state.selectedRunDetail = await api(`/api/mission-execution-runs/${state.selectedRunDetail.run.id}`);
  await refresh();
}

async function submitLead() {
  const org = activeOrgId();
  if (!org || !$('lead-division').value) throw new Error('Create a division first');
  const lead = await api('/api/leads', { method: 'POST', body: JSON.stringify({ division_id: $('lead-division').value, source: $('lead-source').value, contact: { name: $('lead-name').value }, requested_services: $('lead-services').value.split(',').map((x) => x.trim()).filter(Boolean) }) });
  await api(`/api/leads/${lead.id}/normalize`, { method: 'POST', body: '{}' });
  await refresh();
}

async function createTask() {
  const org = activeOrgId();
  if (!org || !$('task-division').value) throw new Error('Create a division first');
  await api('/api/tasks', {
    method: 'POST',
    body: JSON.stringify({
      division_id: $('task-division').value,
      mission_id: $('task-mission').value || null,
      assigned_agent_id: $('task-agent').value || null,
      title: $('task-title').value,
      description: $('task-description').value,
      due_at: $('task-due').value || null,
    }),
  });
  await refresh();
}

async function updateTaskStatus(event) {
  await api(`/api/tasks/${event.target.dataset.taskId}/status`, { method: 'PATCH', body: JSON.stringify({ status: event.target.dataset.status }) });
  await refresh();
}

function workspaceColumn(title, rows, renderRow) {
  const column = document.createElement('section');
  column.className = 'column';
  column.innerHTML = `<h3>${title}</h3>`;
  if (!rows.length) column.append(empty());
  rows.forEach((row) => column.append(renderRow(row)));
  return column;
}

function buildPlanRows() {
  return ACTIVE_BUILD_STEPS.map(([step, title, description]) => ({ step, title, description, status: 'active_sequence' }));
}

function renderAgentBuilder() {
  const output = $('agent-build-output');
  if (output) {
    output.innerHTML = `<strong>Active IVANKO OS sequence only</strong><small>Recorded steps: ${ACTIVE_BUILD_STEPS.map(([step]) => step).join(', ')} · old imported generic map removed</small>`;
  }

  const list = $('agent-build-profile-list');
  if (!list) return;
  list.innerHTML = '';
  if (!state.agentBuildProfiles.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'No saved active build snapshots yet.';
    list.append(p);
    return;
  }
  state.agentBuildProfiles.slice(0, 4).forEach((profile) => {
    list.append(item(profile.profile_name, `${profile.status} · ${profile.created_at}`, 'build snapshot'));
  });

  const board = $('agent-build-step-board');
  if (!board) return;
  board.innerHTML = '';
  const steps = state.agentBuildSteps.length ? state.agentBuildSteps : manualStepSeed;
  const head = document.createElement('div');
  head.className = 'step-executor-head';
  const implemented = steps.filter((step) => ['implemented', 'verified'].includes(step.status)).length;
  head.innerHTML = `<div><p class="eyebrow">Active sequence</p><h3>Current implementation board</h3></div><strong>${implemented}/${steps.length} implemented</strong>`;
  board.append(head);
  const grid = document.createElement('div');
  grid.className = 'manual-step-grid executor-grid';
  steps.forEach((step) => {
    const card = document.createElement('article');
    card.className = `manual-step executor-step ${step.status || 'not_started'}`;
    const persisted = Boolean(step.id);
    card.innerHTML = `<span>${step.step_number}</span><div><h3>${step.title}</h3><p>${step.ivanko_mapping}</p><small>${step.status || 'not_started'}${step.blocker ? ` · blocked: ${step.blocker}` : ''}</small><div class="item-actions">${persisted ? `<button data-action="update-agent-build-step" data-step-id="${step.id}" data-status="in_progress">Start</button><button data-action="update-agent-build-step" data-step-id="${step.id}" data-status="implemented">Implemented</button><button data-action="update-agent-build-step" data-step-id="${step.id}" data-status="verified">Verified</button>` : '<small>Seed active steps to activate controls</small>'}</div></div>`;
    grid.append(card);
  });
  board.append(grid);
}

function renderManual() {
  renderAgentBuilder();
  document.querySelectorAll('.manual-tab').forEach((button) => {
    const active = button.dataset.manualTab === state.manualTab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });

  const box = $('manual-content');
  box.innerHTML = '';

  if (state.manualTab === 'build') {
    const steps = document.createElement('div');
    steps.className = 'manual-step-grid';
    manual.activeSteps.forEach(([number, title, description]) => {
      const card = document.createElement('article');
      card.className = 'manual-step';
      card.innerHTML = `<span>${number}</span><div><h3>${title}</h3><p>${description}</p></div>`;
      steps.append(card);
    });
    box.append(steps);
    return;
  }

  if (state.manualTab === 'production') {
    const grid = document.createElement('div');
    grid.className = 'manual-feature-layout production';
    grid.append(
      workspaceColumn('Ship checklist', manual.checklist, (text) => {
        const row = document.createElement('div');
        row.className = 'check-row';
        row.innerHTML = `<span class="check-box"></span><p>${text}</p>`;
        return row;
      }),
      workspaceColumn('IVANKO OS enforcement', [
        ['Human control', 'All outbound comms, quotes, pricing, and spend stay approval-gated.'],
        ['Data isolation', 'Each business floor keeps independent leads, quotes, jobs, and audit trails.'],
        ['No silent failures', 'Errors go to audit and escalate only when there is real action required.'],
        ['No mock data', 'Dashboards display real API/database records only.'],
      ], ([title, description]) => {
        const card = document.createElement('article');
        card.className = 'manual-card compact';
        card.innerHTML = `<h3>${title}</h3><p>${description}</p>`;
        return card;
      }),
    );
    box.append(grid);
    return;
  }

  const roadmap = document.createElement('div');
  roadmap.className = 'manual-step-grid roadmap';
  manual.roadmap.forEach(([tool, does, why]) => {
    const card = document.createElement('article');
    card.className = 'manual-card';
    card.innerHTML = `<span class="badge">NEXT</span><h3>${tool}</h3><p>${does}</p><small>${why}</small>`;
    roadmap.append(card);
  });
  box.append(roadmap);
}

function setManualTab(event) {
  state.manualTab = event.target.dataset.manualTab;
  renderManual();
}

function applyAgentProfile() {
  state.draftProfileName = 'Active IVANKO OS sequence';
  renderManual();
}

function toggleAgentFeature() {
  renderManual();
}

async function saveAgentBuildProfile() {
  if (!activeOrgId()) throw new Error('Bootstrap/login first');
  await api('/api/agent-builder/profiles', {
    method: 'POST',
    body: JSON.stringify({
      profile_name: state.draftProfileName,
      core_steps: ACTIVE_BUILD_STEPS.map(([step]) => step),
      hermes_picks: [],
      openclaw_picks: [],
      skipped: ['old_imported_generic_map_removed'],
      build_plan: buildPlanRows(),
      status: 'active_sequence',
    }),
  });
  await refresh();
  renderManual();
}

async function seedAgentBuildSteps() {
  if (!activeOrgId()) throw new Error('Bootstrap/login first');
  await api('/api/agent-builder/steps/seed', { method: 'POST', body: JSON.stringify({ steps: manualStepSeed }) });
  await refresh();
  renderManual();
}

async function updateAgentBuildStep(event) {
  await api(`/api/agent-builder/steps/${event.target.dataset.stepId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: event.target.dataset.status, action: `marked_${event.target.dataset.status}`, notes: 'Updated from Agent Manual step board.' }),
  });
  await refresh();
  renderManual();
}

async function runCommandCenterCheck() {
  if (!activeOrgId()) throw new Error('Bootstrap/login first');
  const result = await api('/api/command-center/checks/run', { method: 'POST', body: '{}' });
  state.commandCenter = result.snapshot;
  await refresh();
}

async function loadMissionWorkspace() {
  const missionId = $('workspace-mission').value;
  if (!missionId) throw new Error('Create/select a mission first');
  const detail = await api(`/api/missions/${missionId}`);
  const box = $('workspace-detail');
  box.innerHTML = '';
  box.append(
    workspaceColumn('Assigned agents', detail.agents, (agent) => item(agent.name, `${agent.role} · ${agent.model} · ${agent.id}`, 'agent')),
    workspaceColumn('Tasks', detail.tasks, (task) => item(task.title, `${task.status} · due ${task.due_at || 'unset'} · ${task.id}`, 'task')),
    workspaceColumn('Approvals', detail.approvals, (approval) => item(approval.title, `${approval.status} · ${approval.risk_level} · ${approval.id}`, 'approval')),
    workspaceColumn('Mission chat', detail.messages, (message) => item(message.content.slice(0, 96), `${message.sender_type} · untrusted ${message.is_untrusted ? 'yes' : 'no'} · ${message.created_at}`, 'message')),
    workspaceColumn('History', detail.history, (event) => item(event.message, `${event.event_type} · ${event.created_at}`, event.entity_type || 'event')),
  );
}

async function assignAgentToMission() {
  const missionId = $('workspace-mission').value;
  const agentId = $('workspace-agent').value;
  if (!missionId || !agentId) throw new Error('Select a mission and agent first');
  await api(`/api/missions/${missionId}/agents`, { method: 'POST', body: JSON.stringify({ agent_id: agentId }) });
  await refresh();
  await loadMissionWorkspace();
}

async function addMissionMessage() {
  const missionId = $('workspace-mission').value;
  if (!missionId) throw new Error('Select a mission first');
  await api(`/api/missions/${missionId}/messages`, { method: 'POST', body: JSON.stringify({ content: $('workspace-message').value, sender_type: 'user', is_untrusted: false, metadata: { source: 'mission_workspace_ui' } }) });
  await refresh();
  await loadMissionWorkspace();
}

async function createQuoteDraft() {
  if (!$('quote-division').value) throw new Error('Create a division first');
  const subtotal = Number($('quote-subtotal').value || 0);
  const tax = Number($('quote-tax').value || 0);
  const quote = await api('/api/quotes/drafts', {
    method: 'POST',
    body: JSON.stringify({
      division_id: $('quote-division').value,
      lead_id: $('quote-lead').value || null,
      subtotal_cents: subtotal,
      tax_cents: tax,
      total_cents: subtotal + tax,
      margin_percent: 35,
      assumptions: $('quote-assumptions').value.split('\n').filter(Boolean),
      items: [{ description: $('quote-item-description').value, quantity: 1, unit_price_cents: subtotal, labor_hours: 0, labor_rate_cents: 0 }],
    }),
  });
  state.selectedQuoteId = quote.id;
  await refresh();
}

function selectQuote(event) {
  state.selectedQuoteId = event.target.dataset.quoteId;
  render();
}

async function sendQuoteApproval(quoteId) {
  const targetQuoteId = quoteId || state.selectedQuoteId;
  if (!targetQuoteId) throw new Error('Select a quote first');
  await api(`/api/quotes/${targetQuoteId}/approval`, {
    method: 'POST',
    body: JSON.stringify({
      title: `Quote approval ${targetQuoteId}`,
      draft_content: `Quote ${targetQuoteId} is ready for Ivan review. Draft only; do not send without approval.`,
      agent_reasoning: 'Quote draft created in operator UI and routed to approval center for human control.',
    }),
  });
  await refresh();
}

async function sendSelectedQuoteApproval() {
  await sendQuoteApproval(state.selectedQuoteId);
}

async function decideApproval(event) {
  await api(`/api/approvals/${event.target.dataset.approvalId}/decision`, {
    method: 'PATCH',
    body: JSON.stringify({ action: event.target.dataset.decision, decision_notes: `Operator selected ${event.target.dataset.decision} from approval center UI.` }),
  });
  await refresh();
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function createSeoPage() {
  if (!$('growth-division').value) throw new Error('Create a division first');
  await api('/api/seo/pages', {
    method: 'POST',
    body: JSON.stringify({
      division_id: $('growth-division').value,
      page_type: 'city',
      title: $('seo-title').value,
      slug: slug($('seo-title').value),
      target_keyword: $('seo-keyword').value,
      city: $('seo-city').value,
      schema: { type: 'LocalBusiness', draft_only: true },
    }),
  });
  await refresh();
}

async function createBlogPlan() {
  if (!$('growth-division').value) throw new Error('Create a division first');
  await api('/api/content/blog-plan', {
    method: 'POST',
    body: JSON.stringify({
      division_id: $('growth-division').value,
      title: $('blog-title').value,
      slug: slug($('blog-title').value),
      planned_for: $('content-date').value || null,
      draft_markdown: `# ${$('blog-title').value}\n\nDraft-only content plan. Route final copy through approval before publishing.`,
    }),
  });
  await refresh();
}

async function createSocialPost() {
  if (!$('growth-division').value) throw new Error('Create a division first');
  await api('/api/content/social-posts', {
    method: 'POST',
    body: JSON.stringify({
      division_id: $('growth-division').value,
      channel: 'google_business_profile',
      draft_text: $('social-draft').value,
      scheduled_for: $('content-date').value || null,
    }),
  });
  await refresh();
}

const actions = {
  'bootstrap-owner': bootstrapOwner,
  login,
  refresh,
  'create-division': createDivision,
  'create-workspace': createWorkspace,
  'create-command-center': createCommandCenter,
  'create-mission': createMission,
  'create-mission-from-goal': createMissionFromGoal,
  'generate-mission-plan': generateMissionPlan,
  'run-mission-execution': runMissionExecution,
  'run-workspace-reflection': runWorkspaceReflection,
  'run-readiness-check': runReadinessCheck,
  'create-schedule': createSchedule,
  'run-scheduler-tick': () => runSchedulerTick(false),
  'run-scheduler-tick-force': () => runSchedulerTick(true),
  'run-schedule-now': runScheduleNow,
  'pause-schedule': pauseSchedule,
  'resume-schedule': resumeSchedule,
  'create-budget': createBudget,
  'inspect-execution-run': inspectExecutionRun,
  'inspect-tool-call': inspectToolCall,
  'inspect-approval': inspectApproval,
  'update-execution-step-status': updateExecutionStepStatus,
  'submit-lead': submitLead,
  'create-task': createTask,
  'update-task-status': updateTaskStatus,
  'load-mission-workspace': loadMissionWorkspace,
  'assign-agent-to-mission': assignAgentToMission,
  'add-mission-message': addMissionMessage,
  'create-quote-draft': createQuoteDraft,
  'select-quote': selectQuote,
  'send-quote-approval': (event) => sendQuoteApproval(event.target.dataset.quoteId),
  'send-selected-quote-approval': sendSelectedQuoteApproval,
  'decide-approval': decideApproval,
  'create-seo-page': createSeoPage,
  'create-blog-plan': createBlogPlan,
  'create-social-post': createSocialPost,
  'manual-tab': setManualTab,
  'apply-agent-profile': applyAgentProfile,
  'toggle-agent-feature': toggleAgentFeature,
  'save-agent-build-profile': saveAgentBuildProfile,
  'seed-agent-build-steps': seedAgentBuildSteps,
  'update-agent-build-step': updateAgentBuildStep,
  'run-command-center-check': runCommandCenterCheck,
};

document.addEventListener('click', async (event) => {
  const action = event.target?.dataset?.action;
  if (!action) return;
  try { await actions[action](event); }
  catch (error) { alert(error.message); }
});

document.addEventListener('change', (event) => {
  if (event.target?.id === 'command-workspace') {
    state.selectedWorkspaceId = event.target.value || null;
    state.selectedCommandCenterId = null;
    render();
  }
  if (event.target?.id === 'command-center-select') {
    state.selectedCommandCenterId = event.target.value || null;
    render();
  }
});

setSession({});
renderManual();
refresh();
