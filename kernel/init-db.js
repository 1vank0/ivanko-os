#!/usr/bin/env node
/**
 * pipeline-database — SQLite schema for IVANKO OS pipeline-dashboard
 * Creates pipeline.db with all required tables.
 */
const Database = require('better-sqlite3');
const db = new Database('/Users/lucky/ivanko-os/pipeline/pipeline.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS workflow_executions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workflow_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','completed','failed','retrying')),
    started_at TEXT,
    completed_at TEXT,
    error TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,
    agent TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS workflow_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    execution_id INTEGER NOT NULL REFERENCES workflow_executions(id),
    step_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','completed','failed')),
    started_at TEXT,
    completed_at TEXT,
    error TEXT,
    output TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS agent_heartbeats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'offline' CHECK(status IN ('online','offline','busy','error')),
    current_task TEXT,
    memory_usage REAL,
    last_seen TEXT NOT NULL DEFAULT (datetime('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS queue_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    queue_name TEXT NOT NULL,
    action TEXT NOT NULL,
    payload TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    processed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS approval_items (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    summary TEXT,
    detail TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','revised')),
    risk TEXT NOT NULL DEFAULT 'low' CHECK(risk IN ('low','medium','high')),
    submitted_by TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    resolved_at TEXT
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    details TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Indexes for performance
  CREATE INDEX IF NOT EXISTS idx_workflow_status ON workflow_executions(status);
  CREATE INDEX IF NOT EXISTS idx_workflow_name ON workflow_executions(workflow_name);
  CREATE INDEX IF NOT EXISTS idx_steps_execution ON workflow_steps(execution_id);
  CREATE INDEX IF NOT EXISTS idx_heartbeat_agent ON agent_heartbeats(agent);
  CREATE INDEX IF NOT EXISTS idx_queue_name ON queue_events(queue_name);
  CREATE INDEX IF NOT EXISTS idx_approval_status ON approval_items(status);
  CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs(timestamp);
`);

console.log('✓ Pipeline database created at ~/ivanko-os/pipeline/pipeline.db');
console.log('  Tables: workflow_executions, workflow_steps, agent_heartbeats, queue_events, approval_items, audit_logs');
process.exit(0);
