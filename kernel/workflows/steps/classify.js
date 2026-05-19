/**
 * classify.js — Pipeline Step Block v1.0
 * 
 * Classifies a lead into: fleet_operator, dealer, individual, fleet_owner
 * Uses company name, source, and vehicle info as signals.
 */

module.exports = {
  name: 'classify',
  version: '1.0.0',
  timeout_ms: 15000,
  retry_count: 2,
  async execute(params, ctx) {
    const { db, leadId } = ctx;
    const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId);
    if (!lead) return { status: 'failed', error: 'Lead not found' };

    const company = (lead.company_name || '').toLowerCase();
    const source = (lead.source || '').toLowerCase();

    let classification = 'individual';
    if (company.includes('fleet') || company.includes('logistics') || company.includes('transit')) classification = 'fleet_operator';
    else if (source === 'dealer_portal') classification = 'dealer';
    else if (company.includes('county') || company.includes('city') || company.includes('state') || company.includes('gov')) classification = 'fleet_owner';

    db.prepare("UPDATE leads SET status = 'qualified', updated_at = datetime('now'), notes = ? WHERE id = ?")
      .run(JSON.stringify({ classification }), leadId);

    return { status: 'completed', output: { classification, lead_id: leadId } };
  }
};
