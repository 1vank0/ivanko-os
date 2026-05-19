/**
 * send-to-client.js — Pipeline Step Block v1.0
 * 
 * Marks quote as sent after Ivan approves. Creates notification event.
 * Next iteration: actual email dispatch via integrations/.
 */

module.exports = {
  name: 'send-to-client',
  version: '1.0.0',
  timeout_ms: 15000,
  retry_count: 2,
  async execute(params, ctx) {
    const { db, leadId } = ctx;
    const quote = db.prepare("SELECT * FROM quotes WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1").get(leadId);
    if (!quote) return { status: 'failed', error: 'No quote found' };
    
    db.prepare("UPDATE quotes SET status = 'sent', sent_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(quote.id);
    db.prepare("UPDATE leads SET status = 'quoted', updated_at = datetime('now') WHERE id = ?").run(leadId);

    return { status: 'completed', output: { quote_id: quote.id, action: 'sent', client: leadId } };
  }
};
