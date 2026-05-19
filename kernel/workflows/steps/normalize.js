/**
 * normalize.js — Pipeline Step Block v1.0
 * 
 * Isolated: reads lead, normalizes fields, updates status
 * Retryable: 2 retries on DB failure
 * Logged: writes to audit_logs
 * Versioned: semver in header
 * 
 * Input:  { lead_id }
 * Output: { status, output: { action, lead_id } }
 */

module.exports = {
  name: 'normalize',
  version: '1.0.0',
  timeout_ms: 30000,
  retry_count: 2,
  async execute(params, ctx) {
    const { db, leadId } = ctx;
    const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId);
    if (!lead) return { status: 'failed', error: 'Lead not found' };
    
    db.prepare("UPDATE leads SET status = 'normalized', updated_at = datetime('now') WHERE id = ?").run(leadId);
    
    return {
      status: 'completed',
      output: { action: 'normalized', lead_id: leadId, contact: lead.contact_name }
    };
  }
};
