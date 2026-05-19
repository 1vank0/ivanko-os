#!/usr/bin/env node
/**
 * event-bus.js — IVANKO OS Event Bus
 * 
 * Everything emits events. Events drive automations, analytics, 
 * monitoring, replay, and debugging.
 * 
 * Domain events follow the pattern: entity.action
 * Examples: quote.created, quote.approved, job.created,
 *           agent.failed, workflow.completed, customer.updated
 * 
 * Storage: events.jsonl (append-only log) + memory_events table
 * Retrieval: GET /api/events?type=quote.*&since=ISO&limit=100
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EVENTS_FILE = path.resolve(__dirname, 'events.jsonl');
const DB_PATH = path.resolve(__dirname, '..', 'data', 'pipeline.db');

/**
 * Emit a domain event.
 * @param {string} type — Domain event type (e.g., 'quote.created')
 * @param {object} data — Event payload
 * @param {object} opts — Optional: { agent, entity_type, entity_id, business_id }
 */
function emit(type, data = {}, opts = {}) {
  const event = {
    id: crypto.randomUUID(),
    type,                          // domain event: quote.created, agent.failed
    timestamp: new Date().toISOString(),
    agent: opts.agent || 'system',
    business_id: opts.business_id || null,
    entity_type: opts.entity_type || null,
    entity_id: opts.entity_id || null,
    data,
    version: 1,
  };

  // 1. Write to append-only JSONL log
  try {
    fs.appendFileSync(EVENTS_FILE, JSON.stringify(event) + '\n', 'utf8');
  } catch (e) {
    console.error('[event-bus] Failed to write events.jsonl:', e.message);
  }

  // 2. Write to memory_events table (for SQL querying)
  try {
    const Database = require(path.resolve(__dirname, '..', 'node_modules', 'better-sqlite3'));
    const db = new Database(DB_PATH);
    db.prepare(
      "INSERT INTO memory_events (id, agent_id, event_type, summary, content) VALUES (?, ?, ?, ?, ?)"
    ).run(event.id, opts.agent || 'system', type, 
      typeof data === 'object' ? JSON.stringify(data).substring(0, 200) : String(data).substring(0, 200),
      JSON.stringify(event).substring(0, 1000)
    );
    db.close();
  } catch (e) {
    // DB not available — events still in JSONL
  }

  // 3. Log to console in dev
  const agentStr = opts.agent ? ` [${opts.agent}]` : '';
  console.log(`  📡 ${type}${agentStr} — ${JSON.stringify(data).substring(0, 80)}`);

  return event;
}

/**
 * Query events from the JSONL log.
 * @param {object} filters — { type, since, limit, agent, entity_type, entity_id }
 * @returns {array} Matching events
 */
function query(filters = {}) {
  if (!fs.existsSync(EVENTS_FILE)) return [];

  const raw = fs.readFileSync(EVENTS_FILE, 'utf8').trim();
  if (!raw) return [];

  let events = raw.split('\n').filter(Boolean).map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).filter(Boolean);

  // Filter by type (supports wildcard: 'quote.*')
  if (filters.type) {
    const pattern = filters.type.replace(/\.\*$/, '.');
    events = events.filter(e => e.type.startsWith(pattern));
  }

  // Filter by agent
  if (filters.agent) {
    events = events.filter(e => e.agent === filters.agent);
  }

  // Filter by entity
  if (filters.entity_type) {
    events = events.filter(e => e.entity_type === filters.entity_type);
  }
  if (filters.entity_id) {
    events = events.filter(e => e.entity_id === filters.entity_id);
  }

  // Filter by time
  if (filters.since) {
    const since = new Date(filters.since).getTime();
    events = events.filter(e => new Date(e.timestamp).getTime() >= since);
  }

  // Sort newest first
  events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Limit
  const limit = filters.limit || 100;
  return events.slice(0, limit);
}

/**
 * Get event statistics — counts by type for monitoring.
 */
function stats() {
  const events = query({ limit: 10000 });
  const counts = {};
  for (const e of events) {
    counts[e.type] = (counts[e.type] || 0) + 1;
  }
  return {
    total: events.length,
    by_type: counts,
    time_range: events.length > 0 ? {
      newest: events[0]?.timestamp,
      oldest: events[events.length - 1]?.timestamp,
    } : null
  };
}

module.exports = { emit, query, stats };
