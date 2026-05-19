#!/usr/bin/env node
/**
 * workflow-engine.js — IVANKO OS Pipeline Workflow Engine
 * 
 * Decoupled execution engine for modular, atomic workflow steps.
 * Each step is isolated, retryable, logged, versioned.
 * 
 * Usage:
 *   const engine = require('./workflow-engine');
 *   const result = await engine.execute(workflowId, trigger);
 * 
 * Or CLI:
 *   node workflow-engine.js execute <workflow-id> [trigger-json]
 */

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Find better-sqlite3 from the pipeline directory
const PIPELINE_DIR = path.resolve(__dirname, '..', '..');
const BETTER_SQLITE = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'node_modules', 'better-sqlite3');
const Database = require(BETTER_SQLITE);

const DB_PATH = path.resolve(__dirname, '..', '..', 'data', 'pipeline.db');
const LOG_DIR = path.resolve(__dirname, '..', 'runs');
const STEP_REGISTRY = {};

// ── Step Registry — modular pipeline blocks ──
// Each step is a self-contained function: (params, context) => { return { status, output } }

function registerStep(name, handler) {
  STEP_REGISTRY[name] = handler;
}

// ── Auto-discover steps from steps/ directory ──
(function loadSteps() {
  const stepsDir = path.resolve(__dirname, '..', 'steps');
  if (fs.existsSync(stepsDir)) {
    const files = fs.readdirSync(stepsDir).filter(f => f.endsWith('.js'));
    for (const file of files) {
      try {
        const stepModule = require(path.join(stepsDir, file));
        if (stepModule.name && typeof stepModule.execute === 'function') {
          STEP_REGISTRY[stepModule.name] = stepModule.execute.bind(stepModule);
          console.log(`  [workflow-engine] Loaded step: ${stepModule.name} v${stepModule.version || '?'}`);
        }
      } catch (e) {
        console.error(`  [workflow-engine] Failed to load step ${file}: ${e.message}`);
      }
    }
  }
})();

// ── Built-in step types ──

registerStep('normalize', async (params, ctx) => {
  const { db, leadId } = ctx;
  db.prepare("UPDATE leads SET status = 'normalized', updated_at = datetime('now') WHERE id = ?").run(leadId);
  return { status: 'completed', output: { action: 'normalized', lead_id: leadId } };
});

registerStep('qualify', async (params, ctx) => {
  const { db, leadId } = ctx;
  const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId);
  if (!lead) return { status: 'failed', error: 'Lead not found' };
  // Simple classification heuristic
  const classification = (lead.company_name || '').toLowerCase().includes('fleet') ? 'fleet_operator'
    : (lead.source === 'dealer_portal') ? 'dealer' : 'individual';
  db.prepare("UPDATE leads SET status = 'qualified', updated_at = datetime('now'), notes = ? WHERE id = ?")
    .run(JSON.stringify({ classification }), leadId);
  return { status: 'completed', output: { classification, lead_id: leadId } };
});

registerStep('draft_quote', async (params, ctx) => {
  const { db, leadId } = ctx;
  const quoteId = crypto.randomUUID();
  const now = new Date().toISOString().replace('T', ' ').split('.')[0];
  const subtotal = params.subtotal || 1500;
  db.prepare("INSERT INTO quotes (id, lead_id, status, subtotal, margin_percent, margin_dollar, total, created_at, updated_at) VALUES (?, ?, 'draft', ?, 42, ?, ?, ?, ?)")
    .run(quoteId, leadId, subtotal, Math.round(subtotal * 0.42), Math.round(subtotal * 1.06), now, now);
  return { status: 'completed', output: { quote_id: quoteId, subtotal, total: Math.round(subtotal * 1.06) } };
});

registerStep('submit_approval', async (params, ctx) => {
  const { db, leadId } = ctx;
  const quote = db.prepare("SELECT * FROM quotes WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1").get(leadId);
  const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId);
  const approvalId = 'APR-' + (quote?.id || '').substring(0, 8);
  db.prepare("INSERT INTO approvals (id, type, entity_type, entity_id, summary, status, risk, created_at) VALUES (?, 'quote', 'quote', ?, ?, 'pending', 'medium', datetime('now'))")
    .run(approvalId, quote?.id || leadId,
      `Quote for ${lead?.contact_name || 'Client'}: $${quote?.total || '—'}`);
  return { status: 'approval_required', output: { approval_id: approvalId } };
});

registerStep('send_quote', async (params, ctx) => {
  const { db, leadId } = ctx;
  const quote = db.prepare("SELECT * FROM quotes WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1").get(leadId);
  if (!quote) return { status: 'failed', error: 'No quote found' };
  db.prepare("UPDATE quotes SET status = 'sent', sent_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(quote.id);
  db.prepare("UPDATE leads SET status = 'quoted', updated_at = datetime('now') WHERE id = ?").run(leadId);
  return { status: 'completed', output: { quote_id: quote.id, action: 'sent' } };
});

registerStep('calculate_margin', async (params, ctx) => {
  const { db, leadId } = ctx;
  const quote = db.prepare("SELECT * FROM quotes WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1").get(leadId);
  if (!quote) return { status: 'failed', error: 'No quote' };
  const valid = quote.margin_percent >= 30;
  return { status: 'completed', output: { margin: quote.margin_percent, valid } };
});

registerStep('match_rebates', async (params, ctx) => {
  const { db, leadId } = ctx;
  const quote = db.prepare("SELECT * FROM quotes WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1").get(leadId);
  if (!quote) return { status: 'completed', output: { rebates_matched: 0 } };
  const rebates = db.prepare("SELECT * FROM rebates WHERE status = 'active'").all();
  const matched = rebates.filter(r => quote.subtotal >= (r.minimum_amount || 0));
  return { status: 'completed', output: { matched: matched.length, total_savings: matched.reduce((s, r) => s + (r.rebate_amount || 0), 0) } };
});

registerStep('notify', async (params, ctx) => {
  // Notification is handled asynchronously by quotes-bot — this just logs
  return { status: 'completed', output: { notification: 'queued', channel: 'telegram' } };
});

registerStep('sleep', async (params, ctx) => {
  const ms = params.duration || 1000;
  await new Promise(r => setTimeout(r, ms));
  return { status: 'completed', output: { slept: ms } };
});

// ── Engine Core ──

async function executeWorkflow(workflowId, trigger = {}) {
  const conn = new Database(DB_PATH);
  const wf = conn.prepare("SELECT * FROM workflows WHERE id = ?").get(workflowId);
  if (!wf) { conn.close(); return { ok: false, error: 'Workflow not found' }; }

  let steps = [];
  try {
    steps = typeof wf.definition === 'string' ? JSON.parse(wf.definition) : (wf.definition || []);
  } catch { steps = []; }

  const runId = crypto.randomUUID();
  const now = new Date().toISOString().replace('T', ' ').split('.')[0];
  const leadId = trigger.lead_id || trigger.entity_id || crypto.randomUUID();

  // Create run record
  conn.prepare("INSERT INTO workflow_runs (id, workflow_id, status, trigger_entity, trigger_id, triggered_by, started_at) VALUES (?, ?, 'running', 'trigger', ?, 'engine', ?)")
    .run(runId, wf.id, leadId, now);

  const results = [];
  let failed = false;
  let errorMsg = null;

  for (let i = 0; i < steps.length; i++) {
    const stepDef = steps[i];
    const stepName = stepDef.name || `step-${i + 1}`;
    const stepId = crypto.randomUUID();
    const stepType = stepDef.action || stepName.toLowerCase().replace(/\s+/g, '_');

    conn.prepare("INSERT INTO workflow_steps (id, run_id, step_name, step_order, status, started_at) VALUES (?, ?, ?, ?, 'running', ?)")
      .run(stepId, runId, stepName, i + 1, now);

    // Approval gate
    if (stepDef.approval_required) {
      const approvalId = 'APR-' + runId.substring(0, 8) + '-' + (i + 1);
      conn.prepare("INSERT INTO approvals (id, type, entity_type, entity_id, summary, detail, status, risk, submitted_by, workflow_run_id, created_at) VALUES (?, 'workflow', 'workflow_step', ?, ?, ?, 'pending', ?, ?, ?, ?)")
        .run(approvalId, stepName, stepDef.description || stepName, stepDef.detail || '', stepDef.risk || 'medium', stepDef.agent || 'engine', runId, now);
      conn.prepare("UPDATE workflow_steps SET status = 'completed', completed_at = ?, output = ? WHERE id = ?")
        .run(now, JSON.stringify({ approval_id: approvalId }), stepId);
      results.push({ step: stepName, status: 'approval_required', approval_id: approvalId });
      continue;
    }

    // Execution with retry
    const maxRetries = stepDef.retry_count || 2;
    let stepResult = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Check step registry first, then fall back to existing simulation
        if (STEP_REGISTRY[stepType]) {
          stepResult = await STEP_REGISTRY[stepType](stepDef, { ...trigger, db: conn, leadId, runId, step_id: stepId });
        } else {
          // Execute via engine API or fallback
          stepResult = { status: 'completed', output: { action: stepType, simulated: true } };
        }

        if (stepResult.status === 'failed' && attempt < maxRetries) {
          continue; // retry
        }
        break;
      } catch (err) {
        if (attempt < maxRetries) continue;
        stepResult = { status: 'failed', error: err.message };
      }
    }

    if (stepResult.status === 'failed') {
      failed = true;
      errorMsg = stepResult.error || 'Step failed';
      conn.prepare("UPDATE workflow_steps SET status = 'failed', completed_at = ?, error = ? WHERE id = ?").run(now, errorMsg, stepId);
      results.push({ step: stepName, status: 'failed', error: errorMsg });
      break;
    }

    // Success
    const output = stepResult.output || {};
    conn.prepare("UPDATE workflow_steps SET status = 'completed', completed_at = ?, output = ? WHERE id = ?")
      .run(now, JSON.stringify(output), stepId);
    results.push({ step: stepName, status: 'completed', output });

    // Audit log
    conn.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, workflow_run_id, details) VALUES (?, datetime('now'), ?, 'workflow_step', 'workflow', ?, ?, ?)")
      .run(crypto.randomUUID(), stepDef.agent || 'engine', runId, runId, stepName + ' | ' + JSON.stringify(output).substring(0, 80));
  }

  // Finalize run
  if (failed) {
    conn.prepare("UPDATE workflow_runs SET status = 'failed', completed_at = ?, error = ?, updated_at = ? WHERE id = ?").run(now, errorMsg, now, runId);
  } else {
    conn.prepare("UPDATE workflow_runs SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?").run(now, now, runId);
  }

  conn.prepare("INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, workflow_run_id, details) VALUES (?, datetime('now'), 'workflow-engine', 'workflow_executed', 'workflow', ?, ?, ?)")
    .run(crypto.randomUUID(), wf.slug, runId, `${failed ? 'FAILED' : 'COMPLETED'}: ${wf.name} (${steps.length} steps)`);

  conn.close();

  return {
    ok: !failed,
    run_id: runId,
    status: failed ? 'failed' : 'completed',
    steps: results.length,
    error: errorMsg,
    results
  };
}

// ── Add new steps dynamically ──
function defineStep(name, handler) {
  registerStep(name, handler);
}

// ── CLI ──
if (require.main === module) {
  const [cmd, wfId, triggerJson] = process.argv.slice(2);
  if (cmd === 'execute' && wfId) {
    const trigger = triggerJson ? JSON.parse(triggerJson) : {};
    executeWorkflow(wfId, trigger).then(r => {
      console.log(JSON.stringify(r, null, 2));
      process.exit(r.ok ? 0 : 1);
    });
  } else {
    console.log('Usage: node workflow-engine.js execute <workflow-id> [trigger-json]');
    process.exit(1);
  }
}

module.exports = { executeWorkflow, defineStep, registerStep };
