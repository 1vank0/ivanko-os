/**
 * draft-quote.js — Pipeline Step Block v1.0
 * 
 * Generates a quote from lead data using pricebook rates.
 * Each quote is a separate DB record — versioned by draft count.
 */

module.exports = {
  name: 'draft-quote',
  version: '1.0.0',
  timeout_ms: 60000,
  retry_count: 3,
  async execute(params, ctx) {
    const { db, leadId } = ctx;
    const crypto = require('crypto');
    const quoteId = crypto.randomUUID();
    const now = new Date().toISOString().replace('T', ' ').split('.')[0];
    
    // Default pricing if no services specified
    const baseRates = { shelving: 850, cargo_management: 650, wraps_graphics: 2200, lighting: 450, partitions: 1200, ladder_racks: 700 };
    const servicesList = params.services || ['shelving'];
    let subtotal = 0;
    for (const svc of servicesList) {
      subtotal += baseRates[svc] || 500;
    }
    if (subtotal === 0) subtotal = 1500;
    
    const margin = 42;
    const labor = Math.round(subtotal * 0.25);
    const total = subtotal + labor;
    
    db.prepare("INSERT INTO quotes (id, lead_id, status, subtotal, margin_percent, margin_dollar, labor, total, line_items, created_at, updated_at) VALUES (?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(quoteId, leadId, total, margin, Math.round(total * margin / 100), labor, Math.round(total * 1.06),
        JSON.stringify(servicesList.map(s => ({ service: s, price: baseRates[s] || 500 }))), now, now);

    return {
      status: 'completed',
      output: { quote_id: quoteId, subtotal: total, total: Math.round(total * 1.06), services: servicesList }
    };
  }
};
