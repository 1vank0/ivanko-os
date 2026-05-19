-- IVANKO OS — Full Relational Schema v3.0
-- UUIDs, timestamps, status fields, soft deletes, event logs
-- Each entity follows: id TEXT PRIMARY KEY, created_at, updated_at, deleted_at (soft delete)

-- ── Already existing tables (kept as-is, just noted) ──
-- businesses, floors, departments, leads, customers, vehicles 
-- quotes, jobs, workflows, workflow_runs, workflow_steps
-- agents, approvals, audit_logs, skills, memory_events
-- dealer_accounts, fleet_accounts, portal_requests

-- ── NEW: Contacts (generalized from leads/customers) ──
CREATE TABLE IF NOT EXISTS contacts (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    type TEXT NOT NULL CHECK(type IN ('individual','dealer','fleet','vendor','partner','referral')),
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company TEXT,
    title TEXT,
    address TEXT,
    notes TEXT,
    source TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','blocked')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

-- ── NEW: Dealers (dealership partners) ──
CREATE TABLE IF NOT EXISTS dealers (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    name TEXT NOT NULL,
    contact_name TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    dealer_code TEXT UNIQUE,
    commission_rate REAL DEFAULT 0.1,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','suspended')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

-- ── NEW: Fleets (commercial fleet operators) ──
CREATE TABLE IF NOT EXISTS fleets (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    name TEXT NOT NULL,
    contact_name TEXT,
    email TEXT,
    phone TEXT,
    fleet_size INTEGER DEFAULT 0,
    vehicle_types TEXT DEFAULT '[]',
    contract_start TEXT,
    contract_end TEXT,
    monthly_volume INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','negotiating')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

-- ── NEW: Documents (proposals, contracts, invoices, spec sheets) ──
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    entity_type TEXT NOT NULL CHECK(entity_type IN ('quote','job','customer','dealer','fleet','proposal','invoice','contract')),
    entity_id TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('pdf','docx','xlsx','image','markdown','other')),
    name TEXT NOT NULL,
    path TEXT,
    content TEXT,
    size_bytes INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','final','sent','archived')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

-- ── NEW: Rebates (dealer/fleet rebate programs) ──
CREATE TABLE IF NOT EXISTS rebates (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    dealer_id TEXT REFERENCES dealers(id),
    program_name TEXT NOT NULL,
    description TEXT,
    rebate_type TEXT NOT NULL CHECK(rebate_type IN ('flat','percentage','tiered')),
    rebate_amount REAL DEFAULT 0,
    minimum_amount REAL DEFAULT 0,
    maximum_amount REAL,
    conditions TEXT DEFAULT '{}',
    start_date TEXT,
    end_date TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','expired','pending')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

-- ── NEW: Messages (internal + external communications) ──
CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    thread_id TEXT,
    direction TEXT NOT NULL CHECK(direction IN ('inbound','outbound')),
    channel TEXT NOT NULL CHECK(channel IN ('email','telegram','sms','portal','phone','internal')),
    from_address TEXT,
    to_address TEXT,
    subject TEXT,
    body TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','delivered','failed','read')),
    entity_type TEXT,
    entity_id TEXT,
    requires_approval INTEGER NOT NULL DEFAULT 0,
    approval_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

-- ── NEW: Notifications (system alerts, approvals needed, status changes) ──
CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    type TEXT NOT NULL CHECK(type IN ('approval_required','lead_intake','quote_ready','job_update','system_alert','deadline','error','milestone')),
    channel TEXT NOT NULL DEFAULT 'telegram' CHECK(channel IN ('telegram','email','dashboard','sms')),
    recipient TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','delivered','failed','read')),
    entity_type TEXT,
    entity_id TEXT,
    read_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── NEW: Tasks (agent assignments, to-dos, follow-ups) ──
CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    parent_task_id TEXT REFERENCES tasks(id),
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high','critical')),
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','completed','cancelled','blocked')),
    assigned_to TEXT REFERENCES agents(name),
    assigned_by TEXT,
    entity_type TEXT,
    entity_id TEXT,
    due_at TEXT,
    completed_at TEXT,
    tags TEXT DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

-- ── UPDATED: Add soft delete to existing tables ──
ALTER TABLE customers ADD COLUMN deleted_at TEXT;
ALTER TABLE leads ADD COLUMN deleted_at TEXT;
ALTER TABLE quotes ADD COLUMN deleted_at TEXT;
ALTER TABLE jobs ADD COLUMN deleted_at TEXT;
ALTER TABLE vehicles ADD COLUMN deleted_at TEXT;

-- ── INDEXES ──
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(company);
CREATE INDEX IF NOT EXISTS idx_dealers_code ON dealers(dealer_code);
CREATE INDEX IF NOT EXISTS idx_fleets_name ON fleets(name);
CREATE INDEX IF NOT EXISTS idx_documents_entity ON documents(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_rebates_program ON rebates(program_name);
CREATE INDEX IF NOT EXISTS idx_rebates_dealer ON rebates(dealer_id);
CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_messages_channel ON messages(channel);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_at);

-- ── Soft delete views ──
CREATE VIEW IF NOT EXISTS active_customers AS SELECT * FROM customers WHERE deleted_at IS NULL;
CREATE VIEW IF NOT EXISTS active_leads AS SELECT * FROM leads WHERE deleted_at IS NULL;
CREATE VIEW IF NOT EXISTS active_quotes AS SELECT * FROM quotes WHERE deleted_at IS NULL;
CREATE VIEW IF NOT EXISTS active_jobs AS SELECT * FROM jobs WHERE deleted_at IS NULL;

-- ── Event log for schema migrations ──
INSERT INTO audit_logs (id, timestamp, actor, action, entity_type, entity_id, details)
VALUES (hex(randomblob(16)), datetime('now'), 'system', 'schema_migration', 'database', '004_full_relational', 'Added: contacts, dealers, fleets, documents, rebates, messages, notifications, tasks. Soft deletes on customers, leads, quotes, jobs, vehicles.');
