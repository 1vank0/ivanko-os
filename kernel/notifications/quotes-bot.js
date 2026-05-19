#!/usr/bin/env node
/**
 * quotes-bot.js — IVANKO OS Quote Notification Bot
 * 
 * Polls the engine for new pending approvals and sends Telegram notifications
 * via a dedicated bot token. Runs alongside the engine.
 * 
 * Usage: BOT_TOKEN=8821334196:... node quotes-bot.js
 * Or set in IVANKO_BOT_TOKEN env var
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const ENGINE_PORT = parseInt(process.argv[2]) || 18790;

// ── Config ──
const BOT_TOKEN = process.env.BOT_TOKEN || process.env.IVANKO_BOT_TOKEN || '';
const CHAT_ID = '854573218'; // Ivan's Telegram ID
const ENGINE = `http://localhost:${ENGINE_PORT}`;
const STATE_FILE = path.join(process.env.HOME, 'ivanko-os', 'kernel', 'engine', 'quotes-bot-state.json');
const POLL_INTERVAL_MS = 30000; // 30 seconds

if (!BOT_TOKEN) {
  console.error('ERROR: BOT_TOKEN env var not set');
  console.error('Usage: BOT_TOKEN=xxx node quotes-bot.js');
  process.exit(1);
}

// ── State tracking ──
function readState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch (e) { /* ignore */ }
  return { known_approvals: [], last_lead_count: 0 };
}

function writeState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

// ── Telegram API helper ──
function sendTelegram(message) {
  return new Promise((resolve) => {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    const body = JSON.stringify({
      chat_id: CHAT_ID,
      text: message,
      parse_mode: 'Markdown',
      disable_notification: false,
    });
    const req = https.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          resolve(result.ok);
        } catch (e) {
          resolve(false);
        }
      });
    });
    req.on('error', (e) => {
      console.error('Telegram API error:', e.message);
      resolve(false);
    });
    req.write(body);
    req.end();
  });
}

// ── Fetch approvals from engine ──
function fetchApprovals() {
  return new Promise((resolve) => {
    http.get(`${ENGINE}/approvals`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.approvals || []);
        } catch (e) {
          resolve([]);
        }
      });
    }).on('error', () => resolve([]));
  });
}

// ── Fetch events for lead intake notifications ──
function fetchRecentEvents() {
  return new Promise((resolve) => {
    http.get(`${ENGINE}/events?limit=20`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.events || []);
        } catch (e) {
          resolve([]);
        }
      });
    }).on('error', () => resolve([]));
  });
}

// ── Format a quote approval notification ──
function formatApprovalNotification(approval) {
  const summary = approval.summary || 'New approval needed';
  const lines = [
    `⏳ *Quote Pending — Your Review Needed*`,
    ``,
    `${summary}`,
  ];
  
  if (approval.detail) {
    const detailLines = approval.detail.split('\\n').filter(Boolean);
    for (const line of detailLines.slice(0, 8)) {
      lines.push(line);
    }
  }
  
  lines.push(``);
  lines.push(`ID: \`${approval.id}\``);
  
  if (approval.risk) {
    const riskIcon = approval.risk === 'high' ? '🔴' : approval.risk === 'medium' ? '🟡' : '🟢';
    lines.push(`Risk: ${riskIcon} ${approval.risk}`);
  }
  
  lines.push(``);
  lines.push(`Approve: \`curl -X POST http://localhost:18790/approvals/${approval.id}/approved\``);
  lines.push(`Reject:  \`curl -X POST http://localhost:18790/approvals/${approval.id}/rejected\``);
  
  return lines.join('\n');
}

// ── Format a lead intake notification ──
function formatLeadNotification(event) {
  const data = event.data || {};
  const message = data.message || 'New lead received';
  
  const lines = [
    `📩 *New Lead Intake*`,
    ``,
    `${message}`,
  ];
  
  if (data.approval_id) {
    lines.push(``);
    lines.push(`Approval: \`${data.approval_id}\``);
  }
  if (data.quote_id) {
    lines.push(`Quote: \`${data.quote_id.substring(0, 8)}\``);
  }
  
  return lines.join('\n');
}

// ── Main poll loop ──
async function poll() {
  const state = readState();
  const known = new Set(state.known_approvals || []);
  
  try {
    const approvals = await fetchApprovals();
    // Approval is pending if: status is 'pending', OR no status AND no decision (unprocessed)
    const pending = approvals.filter(a => a.status === 'pending' || (!a.decision && !a.status));
    
    // Check for new pending approvals
    let newCount = 0;
    for (const app of pending) {
      if (!known.has(app.id)) {
        known.add(app.id);
        const msg = formatApprovalNotification(app);
        const sent = await sendTelegram(msg);
        if (sent) {
          console.log(`[${new Date().toISOString()}] Sent: ${app.id} — ${(app.summary||'').substring(0, 40)}`);
          newCount++;
        } else {
          console.error(`[${new Date().toISOString()}] FAILED: ${app.id}`);
        }
        // Rate limit: 1 msg per second
        await new Promise(r => setTimeout(r, 1000));
      }
    }
    
    // Also check for new lead intake events
    const events = await fetchRecentEvents();
    const leadEvents = events.filter(e => 
      (e.type === 'lead_intake' || e.subtype === 'lead_intake') &&
      e.timestamp > (state.last_event_check || '2020-01-01') &&
      !known.has('event_' + e.timestamp)
    );
    
    for (const ev of leadEvents) {
      known.add('event_' + ev.timestamp);
      const msg = formatLeadNotification(ev);
      await sendTelegram(msg);
      console.log(`[${new Date().toISOString()}] Sent lead event notification`);
      await new Promise(r => setTimeout(r, 1000));
    }
    
    // Update state
    writeState({
      known_approvals: Array.from(known),
      last_event_check: new Date().toISOString(),
      last_lead_count: leadEvents.length,
    });
    
  } catch (e) {
    console.error('Poll error:', e.message);
  }
}

// ── Start ──
console.log(`\n  ⬡ IVANKO OS — Quotes Bot`);
console.log(`  ─────────────────────────`);
console.log(`  Target  : Engine on :${ENGINE_PORT}`);
console.log(`  Chat    : ${CHAT_ID}`);
console.log(`  Poll    : Every ${POLL_INTERVAL_MS/1000}s`);
console.log(`  State   : ${STATE_FILE}`);
console.log(`\n  Watching for new approvals...\n`);

// Poll immediately, then on interval
poll();
setInterval(poll, POLL_INTERVAL_MS);

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  process.exit(0);
});
process.on('SIGTERM', () => {
  process.exit(0);
});
