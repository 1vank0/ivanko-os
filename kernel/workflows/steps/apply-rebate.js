/**
 * apply-rebate.js — Pipeline Step Block v1.0
 * 
 * Matches active rebate programs to current quote.
 * Updates margin with rebate savings if applicable.
 */

module.exports = {
  name: 'apply-rebate',
  version: '1.0.0',
  timeout_ms: 15000,
  retry_count: 2,
  async execute(params, ctx) {
    const { db, leadId } = ctx;
    const quote = db.prepare("SELECT * FROM quotes WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1").get(leadId);
    if (!quote) return { status: 'completed', output: { matched: 0 } };

    const rebates = db.prepare("SELECT * FROM rebates WHERE status = 'active'").all();
    const matched = rebates.filter(r => quote.subtotal >= (r.minimum_amount || 0));
    
    if (matched.length > 0) {
      const totalSavings = matched.reduce((s, r) => s + (r.rebate_amount || 0), 0);
      const newTotal = quote.total - totalSavings;
      db.prepare("UPDATE quotes SET margin_percent = 48, margin_dollar = ?, total = ?, updated_at = datetime('now') WHERE id = ?")
        .run(Math.round(newTotal * 0.48), newTotal, quote.id);
    }

    return { status: 'completed', output: { matched: matched.length, savings: matched.reduce((s, r) => s + (r.rebate_amount || 0), 0) } };
  }
};
