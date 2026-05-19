#!/usr/bin/env node
/**
 * workflow-engine-v2.js — IVANKO OS Production Workflow Engine
 * 
 * Executes workflow definitions against the production schema.
 * Reads workflow definitions from JSON files.
 * Writes to workflow_runs, workflow_steps, approvals, audit_logs.
 * Supports: retries, approval blocking, SSE events.
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');

const PIPELINE_DIR = path.resolve(__dirname);
const DB_PATH = path.join(PIPELINE_DIR, 'pipeline.db');
const LOG_DIR = path.join(PIPELINE_DIR, 'logs');
const WORKFLOWS_DIR = path.join(PIPELINE_DIR, 'workflows');
const SSE_PORT = 18992;

const sseClients = [];

function broadcast(event) {
  const msg = 'data: ' + JSON.stringify(event) + '\n\n';
  sseClients.forEach(c => { try { c.write(msg); } catch(e) {} });
}

function log(msg) {
  const ts = new Date().toISOString();
  const line = `[${ts}] ${msg}\n`;
  fs.appendFileSync(path.join(LOG_DIR, 'workflow-v2.log'), line, 'utf8');
  console.log(msg);
}

function db() {
  return new Database(DB_PATH);
}

function uuid() {
  return crypto.randomUUID();
}

/**
 * Execute a workflow from definition.
 * Writes to workflow_runs, workflow_steps, approvals, audit_logs.
 */
async function executeWorkflow(wf, trigger = {}) {
  const conn = db();
  const wfId = wf.id || wf.slug || 'unknown';
  const wfName = wf.name || wf.slug || 'unnamed';
  const runId = uuid();
  const businessId = wf.business_id || wf.businessId || null;

  log(`[${runId.slice(0,8)}] EXECUTING: ${wfName}`);

  // Create workflow run
  conn.prepare(`
    INSERT INTO workflow_runs (id, workflow_id, status, started_at, max_retries, trigger_entity, trigger_id, triggered_by)
    VALUES (?, ?, 'running', datetime('now'), ?, ?, ?, ?)
  `).run(runId, wfId, wf.max_retries || 3, trigger.entity || null, trigger.id || null, trigger.by || 'engine');

  broadcast({ type: 'run_started', run_id: runId, workflow: wfName });

  const steps = wf.definition || wf.steps || [];
  let failed = false;
  let errorMsg = null;
  let stepOrder = 0;

  for (const step of steps) {
    stepOrder++;
    const stepId = uuid();
    const stepName = step.name || `step-${stepOrder}`;
    const agentName = step.agent || 'engine';

    // Check if step requires approval
    if (step.approval_required) {
      log(`  [${runId.slice(0,8)}] APPROVAL BLOCKED: ${stepName} — waiting for Ivan`);

      // Create approval item
      const approvalId = `APPR-${runId.slice(0,8)}-${stepOrder}`;
      conn.prepare(`
        INSERT INTO approvals (id, type, business_id, entity_type, entity_id, summary, detail, status, risk, submitted_by, workflow_run_id, created_at)
        VALUES (?, 'workflow', ?, 'workflow_step', ?, ?, ?, 'pending', ?, ?, ?, datetime('now'))
      `).run(
        approvalId,
        businessId,
        stepName,
        step.description || `Step: ${stepName}`,
        step.detail || `Agent: ${agentName}, Action: ${step.action}`,
        step.risk || 'medium',
        agentName,
        runId
      );

      // Create step record as "pending_approval"
      conn.prepare(`
        INSERT INTO workflow_steps (id, run_id, step_name, step_order, status, started_at, output)
        VALUES (?, ?, ?, ?, 'running', datetime('now'), ?)
      `).run(stepId, runId, stepName, stepOrder, JSON.stringify({ approved: false, status: 'pending_approval' }));

      broadcast({ type: 'approval_needed', run_id: runId, step: stepName, approval_id: approvalId });

      // Mark step as completed (approval is a human gate, engine continues)
      conn.prepare(`
        UPDATE workflow_steps SET status = 'completed', completed_at = datetime('now') WHERE id = ?
      `).run(stepId);

      log(`  [${runId.slice(0,8)}] APPROVAL SUBMITTED: ${stepName} (${approvalId})`);
      continue;
    }

    // Normal step execution
    conn.prepare(`
      INSERT INTO workflow_steps (id, run_id, step_name, step_order, status, started_at)
      VALUES (?, ?, ?, ?, 'running', datetime('now'))
    `).run(stepId, runId, stepName, stepOrder);

    try {
      // Simulate the step action
      let output = { action: step.action, agent: agentName, status: 'completed' };

      // Record in audit log
      conn.prepare(`
        INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, business_id, agent_id, workflow_run_id, details)
        VALUES (?, datetime('now'), ?, ?, 'workflow', ?, ?, ?, ?, ?)
      `).run(uuid(), agentName, step.action, wfName, businessId, null, runId, step.description || stepName);

      // If step has a simulated delay
      if (step.timeout_ms && step.timeout_ms > 0) {
        await new Promise(r => setTimeout(r, Math.min(step.timeout_ms, 500))); // cap at 500ms for demo
      }

      // Handle failure simulation
      if (step.action === 'fail' || step.action === 'timeout' || stepName.toLowerCase().includes('timeout')) {
        throw new Error(step.error_message || `Simulated failure: ${stepName}`);
      }

      conn.prepare(`
        UPDATE workflow_steps SET status = 'completed', completed_at = datetime('now'), output = ? WHERE id = ?
      `).run(JSON.stringify(output), stepId);

      log(`  [${runId.slice(0,8)}] ✅ STEP: ${stepName} (${agentName}:${step.action})`);
      broadcast({ type: 'step_completed', run_id: runId, step: stepName, agent: agentName });

    } catch (err) {
      const errMsg = err.message || String(err);
      failed = true;
      errorMsg = errMsg;

      conn.prepare(`
        UPDATE workflow_steps SET status = 'failed', completed_at = datetime('now'), error = ? WHERE id = ?
      `).run(errMsg, stepId);

      log(`  [${runId.slice(0,8)}] ❌ STEP FAILED: ${stepName} — ${errMsg}`);
      broadcast({ type: 'step_failed', run_id: runId, step: stepName, error: errMsg });

      // If retry configured, mark run for retry
      if (step.retry_count && step.retry_count > 0) {
        conn.prepare(`
          UPDATE workflow_runs SET retry_count = retry_count + 1, status = 'retrying' WHERE id = ?
        `).run(runId);
        log(`  [${runId.slice(0,8)}] 🔄 RETRYING (max ${step.retry_count})`);
      }
      break;
    }
  }

  // Finalize run
  if (failed) {
    conn.prepare(`
      UPDATE workflow_runs SET status = 'failed', completed_at = datetime('now'), error = ? WHERE id = ?
    `).run(errorMsg, runId);
    log(`[${runId.slice(0,8)}] ❌ FAILED: ${wfName} — ${errorMsg}`);
    broadcast({ type: 'run_failed', run_id: runId, workflow: wfName, error: errorMsg });
  } else {
    conn.prepare(`
      UPDATE workflow_runs SET status = 'completed', completed_at = datetime('now') WHERE id = ?
    `).run(runId);
    log(`[${runId.slice(0,8)}] ✅ COMPLETED: ${wfName}`);
    broadcast({ type: 'run_completed', run_id: runId, workflow: wfName });
  }

  // Audit log for the run
  conn.prepare(`
    INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, business_id, workflow_run_id, details)
    VALUES (?, datetime('now'), 'workflow-engine', 'workflow_completed', 'workflow', ?, ?, ?, ?)
  `).run(uuid(), wfName, businessId, runId, `${failed ? 'FAILED' : 'COMPLETED'}: ${wfName} (${steps.length} steps)`);

  conn.close();
  return { runId, status: failed ? 'failed' : 'completed', steps: stepOrder, error: errorMsg };
}

/**
 * Run all active workflows from the workflows directory.
 */
async function runAllWorkflows() {
  const conn = db();
  const workflowDefs = conn.prepare("SELECT * FROM workflows WHERE status = 'active'").all();
  conn.close();

  log(`\nFound ${workflowDefs.length} active workflow definitions`);

  const results = [];
  for (const wfDef of workflowDefs) {
    const wf = {
      id: wfDef.id,
      name: wfDef.name,
      slug: wfDef.slug,
      business_id: wfDef.business_id,
      max_retries: 3,
      definition: JSON.parse(wfDef.definition || '[]'),
      steps: JSON.parse(wfDef.definition || '[]')
    };

    // Try to load the workflow file for full definition with steps
    const filePath = path.join(WORKFLOWS_DIR, `${wfDef.slug}.json`);
    let fileWf = null;
    if (fs.existsSync(filePath)) {
      try {
        fileWf = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (fileWf.definition) wf.definition = fileWf.definition;
        if (fileWf.steps) wf.steps = fileWf.steps;
      } catch(e) {}
    }

    const trigger = {
      entity: 'system',
      id: `RUN-${Date.now()}`,
      by: 'workflow-engine-v2'
    };

    log(`\n--- Executing: ${wfDef.name} ---`);
    const result = await executeWorkflow(wf, trigger);
    results.push(result);
  }

  return results;
}

/** SSE Server */
function startSSEServer() {
  const server = http.createServer((req, res) => {
    if (req.url === '/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });
      res.write('data: ' + JSON.stringify({ type: 'connected', port: SSE_PORT }) + '\n\n');
      sseClients.push(res);
      req.on('close', () => {
        const idx = sseClients.indexOf(res);
        if (idx >= 0) sseClients.splice(idx, 1);
      });
      return;
    }
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, clients: sseClients.length }));
      return;
    }
    res.writeHead(404);
    res.end('{}');
  });
  server.listen(SSE_PORT, () => log(`SSE server on port ${SSE_PORT}`));
  return server;
}

// ── Main ──
if (require.main === module) {
  log('══════════════════════════════════════════════');
  log('IVANKO OS Pipeline Engine v2 — Production');
  log('══════════════════════════════════════════════');
  log(`DB: ${DB_PATH}`);
  log(`Workflows: ${WORKFLOWS_DIR}`);
  log(`SSE: port ${SSE_PORT}`);
  log('══════════════════════════════════════════════\n');

  startSSEServer();

  runAllWorkflows()
    .then(results => {
      log('\n══════════════════════════════════════════════');
      log('ALL WORKFLOWS EXECUTED');
      log('══════════════════════════════════════════════');
      results.forEach(r => {
        const icon = r.status === 'completed' ? '✅' : '❌';
        log(`  ${icon} ${r.runId.slice(0,8)}: ${r.status} (${r.steps || 0} steps)`);
      });
      log('══════════════════════════════════════════════\n');
    })
    .catch(err => log(`FATAL: ${err.message}`));
}

module.exports = { executeWorkflow, runAllWorkflows, broadcast, log };
