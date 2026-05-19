/**
 * approval-gate.js — Pipeline Step Block v1.0
 * 
 * Creates an approval queue entry. Pipeline HALTS until Ivan decides.
 * Non-blocking in execution — approval is checked asynchronously.
 */

module.exports = {
  name: 'approval-gate',
  version: '1.0.0',
  timeout_ms: 5000,
  retry_count: 1,
  async execute(params, ctx) {
    const { db, leadId, runId } = ctx;
    const crypto = require('crypto');
    const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId);
    const quote = db.prepare("SELECT * FROM quotes WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1").get(leadId);
    const approvalId = 'APR-' + (quote?.id || leadId).substring(0, 8);
    
    db.prepare("INSERT INTO approvals (id, type, entity_type, entity_id, summary, detail, status, risk, submitted_by, workflow_run_id, created_at) VALUES (?, 'quote', 'quote', ?, ?, ?, 'pending', 'medium', 'workflow-engine', ?, datetime('now'))")
      .run(approvalId, quote?.id || leadId,
        `Quote for ${lead?.contact_name || 'Client'}: $${quote?.total || '—'}`,
        `Lead: ${lead?.contact_name || ''}\nServices: ${(quote?.line_items || '[]').substring(0, 100)}\nTotal: $${quote?.total || '—'}`,
        runId);

    return { status: 'approval_required', output: { approval_id: approvalId } };
  }
};
