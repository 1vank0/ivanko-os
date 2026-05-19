#!/usr/bin/env node
/**
 * workflow-engine.js — IVANKO OS Pipeline Workflow Engine
 * 
 * Executes workflow definitions, logs to SQLite, emits SSE events.
 * Supports retries, sequential steps, and state tracking.
 * 
 * Usage:
 *   node workflow-engine.js <workflow-definition.json> [--sse-port 18991]
 *   Or import as module for programmatic use.
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PIPELINE_DIR = path.resolve(__dirname);
const DB_PATH = path.join(PIPELINE_DIR, 'pipeline.db');
const LOG_DIR = path.join(PIPELINE_DIR, 'logs');
const SSE_PORT = parseInt(process.argv.find(a => a.startsWith('--sse-port='))?.split('=')[1] || '18991');
const WORKFLOW_FILE = process.argv[2];

// SSE subscribers
const sseClients = [];

function broadcast(event) {
  const msg = 'data: ' + JSON.stringify(event) + '\n\n';
  for (const client of sseClients) {
    try { client.write(msg); } catch(e) { /* client gone */ }
  }
  sseClients.filter(c => {
    try { return c.writable; } catch(e) { return false; }
  });
}

/** Log to file */
function log(msg) {
  const ts = new Date().toISOString();
  const line = `[${ts}] ${msg}\n`;
  fs.appendFileSync(path.join(LOG_DIR, 'workflow.log'), line, 'utf8');
  console.log(msg);
}

/** Get DB connection */
function db() {
  return new Database(DB_PATH);
}

/**
 * Execute a single workflow run.
 * @param {Object} wf — workflow definition with steps, retries, etc.
 * @param {Object} context — shared context across steps
 * @returns {Object} — execution result
 */
async function executeWorkflow(wf, context = {}) {
  const conn = db();
  const workflowName = wf.name || wf.workflow_name || 'unnamed';
  const maxRetries = wf.max_retries || 3;
  
  // Create execution record
  const execStmt = conn.prepare(`
    INSERT INTO workflow_executions (workflow_name, status, started_at, max_retries, agent)
    VALUES (?, 'running', datetime('now'), ?, ?)
  `);
  const info = execStmt.run(workflowName, maxRetries, wf.agent || 'engine');
  const executionId = info.lastInsertRowid;
  log(`[${executionId}] STARTED: ${workflowName}`);
  broadcast({ type: 'workflow_started', execution_id: executionId, workflow: workflowName });
  
  const steps = wf.steps || [];
  let failed = false;
  let errorMsg = null;
  
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const stepName = step.name || step.step_name || `step-${i+1}`;
    
    // Create step record
    const stepStmt = conn.prepare(`
      INSERT INTO workflow_steps (execution_id, step_name, status, started_at)
      VALUES (?, ?, 'running', datetime('now'))
    `);
    const stepInfo = stepStmt.run(executionId, stepName);
    const stepId = stepInfo.lastInsertRowid;
    
    log(`  [${executionId}/${stepId}] STEP: ${stepName}`);
    broadcast({ type: 'step_started', execution_id: executionId, step_id: stepId, step: stepName });
    
    try {
      // Determine how to execute this step
      let output = null;
      
      if (typeof step.handler === 'function') {
        output = await step.handler(context);
      } else if (step.action === 'sleep') {
        const ms = step.duration || step.ms || 100;
        await new Promise(r => setTimeout(r, ms));
        output = `slept ${ms}ms`;
      } else if (step.action === 'simulate') {
        // Simulate an action — log to audit trail
        simulateAuditAction(conn, step, workflowName);
        output = step.output || `simulated: ${step.description || stepName}`;
      } else if (step.action === 'fail') {
        throw new Error(step.error_message || `Simulated failure in step: ${stepName}`);
      } else if (step.action === 'engine_event') {
        // Post event to engine
        const eventPayload = step.payload || {};
        // Also log approval item if type is approval
        if (eventPayload.type === 'approval' || stepName.toLowerCase().includes('approval')) {
          const aStmt = conn.prepare(`
            INSERT OR IGNORE INTO approval_items (id, type, summary, detail, status, risk, submitted_by, created_at)
            VALUES (?, ?, ?, ?, 'pending', ?, ?, datetime('now'))
          `);
          const aId = step.approval_id || `APPROVAL-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;
          aStmt.run(aId, step.approval_type || 'quote', step.summary || step.description, step.detail || '', step.risk || 'low', step.submitted_by || 'engine');
          broadcast({ type: 'approval_created', approval_id: aId, summary: step.summary });
          output = `approval created: ${aId}`;
        }
        output = output || `event: ${stepName}`;
      } else {
        output = `executed: ${stepName}`;
      }
      
      // Mark step completed
      const updateStmt = conn.prepare(`
        UPDATE workflow_steps SET status = 'completed', completed_at = datetime('now'), output = ? WHERE id = ?
      `);
      updateStmt.run(JSON.stringify(output), stepId);
      
      broadcast({ type: 'step_completed', execution_id: executionId, step_id: stepId, step: stepName, output });
      
    } catch (err) {
      const errMsg = err.message || String(err);
      failed = true;
      errorMsg = errMsg;
      
      // Mark step failed
      const updateStmt = conn.prepare(`
        UPDATE workflow_steps SET status = 'failed', completed_at = datetime('now'), error = ? WHERE id = ?
      `);
      updateStmt.run(errMsg, stepId);
      
      log(`  [${executionId}/${stepId}] FAILED: ${stepName} — ${errMsg}`);
      broadcast({ type: 'step_failed', execution_id: executionId, step_id: stepId, step: stepName, error: errMsg });
      break;
    }
  }
  
  // Update execution record
  if (failed) {
    conn.prepare(`
      UPDATE workflow_executions SET status = 'failed', completed_at = datetime('now'), error = ? WHERE id = ?
    `).run(errorMsg, executionId);
    log(`[${executionId}] FAILED: ${workflowName} — ${errorMsg}`);
    broadcast({ type: 'workflow_failed', execution_id: executionId, workflow: workflowName, error: errorMsg });
  } else {
    conn.prepare(`
      UPDATE workflow_executions SET status = 'completed', completed_at = datetime('now') WHERE id = ?
    `).run(executionId);
    log(`[${executionId}] COMPLETED: ${workflowName}`);
    broadcast({ type: 'workflow_completed', execution_id: executionId, workflow: workflowName });
  }
  
  conn.close();
  return { executionId, status: failed ? 'failed' : 'completed', error: errorMsg };
}

/** Simulate audit action in the database */
function simulateAuditAction(conn, step, workflowName) {
  const auditStmt = conn.prepare(`
    INSERT INTO audit_logs (timestamp, actor, action, entity_type, entity_id, details)
    VALUES (datetime('now'), ?, ?, ?, ?, ?)
  `);
  auditStmt.run(
    step.actor || 'engine',
    step.action || 'simulated',
    step.entity_type || 'workflow',
    step.entity_id || workflowName,
    step.details || step.description || 'Simulated step execution'
  );
  
  // Also add queue event
  const queueStmt = conn.prepare(`
    INSERT INTO queue_events (queue_name, action, payload, created_at)
    VALUES (?, ?, ?, datetime('now'))
  `);
  queueStmt.run(
    step.queue || 'default',
    step.queue_action || 'processed',
    JSON.stringify({ workflow: workflowName, step: step.name, description: step.description })
  );
}

/** Retry a failed workflow execution */
function retryExecution(executionId) {
  const conn = db();
  const exec = conn.prepare('SELECT * FROM workflow_executions WHERE id = ?').get(executionId);
  if (!exec) {
    conn.close();
    return { error: `Execution ${executionId} not found` };
  }
  
  if (exec.status !== 'failed') {
    conn.close();
    return { error: `Execution ${executionId} is not failed (status: ${exec.status})` };
  }
  
  const newRetry = (exec.retry_count || 0) + 1;
  if (newRetry > exec.max_retries) {
    conn.prepare(`UPDATE workflow_executions SET status = 'failed', retry_count = ?, error = ? WHERE id = ?`)
      .run(newRetry, `Max retries (${exec.max_retries}) exceeded`, executionId);
    conn.close();
    return { error: `Max retries (${exec.max_retries}) exceeded for execution ${executionId}` };
  }
  
  conn.prepare(`UPDATE workflow_executions SET status = 'retrying', retry_count = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(newRetry, executionId);
  conn.close();
  
  log(`[${executionId}] RETRYING (attempt ${newRetry}/${exec.max_retries})`);
  broadcast({ type: 'workflow_retrying', execution_id: executionId, attempt: newRetry, max: exec.max_retries });
  
  return { ok: true, executionId, retryCount: newRetry };
}

/** Start SSE server for live updates */
function startSSEServer() {
  const server = http.createServer((req, res) => {
    if (req.url === '/events' || req.url === '/sse') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });
      res.write('data: ' + JSON.stringify({ type: 'connected', ts: new Date().toISOString() }) + '\n\n');
      sseClients.push(res);
      req.on('close', () => {
        const idx = sseClients.indexOf(res);
        if (idx >= 0) sseClients.splice(idx, 1);
      });
      return;
    }
    
    // Health check
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, clients: sseClients.length }));
      return;
    }
    
    // Retry endpoint
    if (req.url.startsWith('/retry/')) {
      const id = parseInt(req.url.replace('/retry/', ''));
      const result = retryExecution(id);
      res.writeHead(result.error ? 400 : 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }
    
    res.writeHead(404);
    res.end('{}');
  });
  
  server.listen(SSE_PORT, () => {
    log(`SSE server running on port ${SSE_PORT} (${sseClients.length} clients)`);
  });
  
  return server;
}

/** Load and run a workflow from file */
async function runWorkflowFromFile(filePath) {
  if (!fs.existsSync(filePath)) {
    log(`ERROR: Workflow file not found: ${filePath}`);
    process.exit(1);
  }
  const wfContent = fs.readFileSync(filePath, 'utf8');
  const wf = JSON.parse(wfContent);
  log(`Loading workflow: ${wf.name || wf.workflow_name || filePath}`);
  const result = await executeWorkflow(wf);
  log(`Result: ${JSON.stringify(result)}`);
  return result;
}

// ── Main ───────────────────────────────────────────────────────
if (require.main === module) {
  log('═══════════════════════════════════');
  log('IVANKO OS Pipeline Workflow Engine');
  log(`DB: ${DB_PATH}`);
  log(`Logs: ${LOG_DIR}`);
  log('═══════════════════════════════════\n');
  
  const sseServer = startSSEServer();
  
  if (WORKFLOW_FILE) {
    runWorkflowFromFile(WORKFLOW_FILE)
      .catch(err => {
        log(`FATAL: ${err.message}`);
        process.exit(1);
      });
  } else {
    log('No workflow file specified. SSE server running.');
    log('Usage: node workflow-engine.js <workflow.json> [--sse-port=18991]');
  }
}

module.exports = { executeWorkflow, retryExecution, broadcast, log, db };
