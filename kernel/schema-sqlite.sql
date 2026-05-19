-- PDB-002 Schema: SQLite Compatible (local dev fallback)
-- Same structure as Postgres but with SQLite-compatible types

BEGIN;

-- ─── Businesses ───
CREATE TABLE IF NOT EXISTS businesses (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','sandbox','planned','archived')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Floors ───
CREATE TABLE IF NOT EXISTS floors (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','planned')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Departments ───
CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    floor_id TEXT NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    function TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Agents ───
CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    display_name TEXT,
    role TEXT NOT NULL,
    emoji TEXT,
    floor_id TEXT REFERENCES floors(id),
    department_id TEXT REFERENCES departments(id),
    status TEXT NOT NULL DEFAULT 'offline' CHECK(status IN ('online','busy','offline','error')),
    current_task TEXT,
    active_skill TEXT,
    last_heartbeat TEXT,
    last_success TEXT,
    last_failure TEXT,
    approval_required INTEGER NOT NULL DEFAULT 0,
    config TEXT DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Skills (Skill Forge) ───
CREATE TABLE IF NOT EXISTS skills (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    forge_status TEXT NOT NULL DEFAULT 'observed_only' CHECK(forge_status IN ('observed_only','parsed','simulated','sandbox_operational','production_operational')),
    source TEXT NOT NULL DEFAULT 'custom' CHECK(source IN ('skool','clawhub','custom','workspace')),
    source_url TEXT,
    assigned_agents TEXT DEFAULT '[]',
    artifacts TEXT DEFAULT '[]',
    build_ticket TEXT,
    last_validated TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Workflow Definitions ───
CREATE TABLE IF NOT EXISTS workflows (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    business_id TEXT REFERENCES businesses(id),
    description TEXT,
    trigger_event TEXT NOT NULL,
    definition TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','deprecated')),
    version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Workflow Runs ───
CREATE TABLE IF NOT EXISTS workflow_runs (
    id TEXT PRIMARY KEY,
    workflow_id TEXT NOT NULL REFERENCES workflows(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','completed','failed','retrying','cancelled')),
    trigger_entity TEXT,
    trigger_id TEXT,
    started_at TEXT,
    completed_at TEXT,
    error TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,
    triggered_by TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Workflow Steps ───
CREATE TABLE IF NOT EXISTS workflow_steps (
    id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL REFERENCES workflow_runs(id) ON DELETE CASCADE,
    step_name TEXT NOT NULL,
    step_order INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','completed','failed','skipped')),
    started_at TEXT,
    completed_at TEXT,
    error TEXT,
    output TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Approvals ───
CREATE TABLE IF NOT EXISTS approvals (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK(type IN ('quote','message','task','workflow','agent','skill','vendor','lead')),
    business_id TEXT REFERENCES businesses(id),
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    summary TEXT,
    detail TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','revised')),
    risk TEXT NOT NULL DEFAULT 'low' CHECK(risk IN ('low','medium','high')),
    submitted_by TEXT NOT NULL,
    submitted_agent_id TEXT REFERENCES agents(id),
    resolved_by TEXT,
    workflow_run_id TEXT REFERENCES workflow_runs(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    resolved_at TEXT
);

-- ─── Audit Log ───
CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL DEFAULT (datetime('now')),
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    business_id TEXT REFERENCES businesses(id),
    agent_id TEXT REFERENCES agents(id),
    workflow_run_id TEXT REFERENCES workflow_runs(id),
    details TEXT,
    metadata TEXT DEFAULT '{}'
);

-- ─── Memory Events ───
CREATE TABLE IF NOT EXISTS memory_events (
    id TEXT PRIMARY KEY,
    agent_id TEXT REFERENCES agents(id),
    event_type TEXT NOT NULL,
    summary TEXT,
    content TEXT,
    source TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── CRM Tables ───
CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    source TEXT NOT NULL CHECK(source IN ('website','email','phone','dealer_portal','manual','referral','other')),
    status TEXT NOT NULL DEFAULT 'raw' CHECK(status IN ('raw','normalized','qualified','quoted','converted','lost','archived')),
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    company_name TEXT,
    notes TEXT,
    confidence_score INTEGER CHECK(confidence_score BETWEEN 0 AND 100),
    assigned_agent_id TEXT REFERENCES agents(id),
    converted_to_customer_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    lead_id TEXT REFERENCES leads(id),
    type TEXT NOT NULL CHECK(type IN ('individual','fleet_operator','dealer','fleet_owner')),
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company TEXT,
    address TEXT,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','past')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY,
    customer_id TEXT REFERENCES customers(id),
    year INTEGER,
    make TEXT,
    model TEXT,
    trim TEXT,
    vin TEXT,
    mileage INTEGER,
    license_plate TEXT,
    color TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    lead_id TEXT REFERENCES leads(id),
    customer_id TEXT REFERENCES customers(id),
    vehicle_id TEXT REFERENCES vehicles(id),
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending_approval','approved','sent','accepted','rejected','revised')),
    subtotal REAL DEFAULT 0,
    margin_percent REAL,
    margin_dollar REAL,
    tax REAL DEFAULT 0,
    total REAL DEFAULT 0,
    line_items TEXT DEFAULT '[]',
    assumptions TEXT DEFAULT '[]',
    drafted_by TEXT REFERENCES agents(id),
    approved_by TEXT,
    sent_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    quote_id TEXT REFERENCES quotes(id),
    customer_id TEXT REFERENCES customers(id),
    vehicle_id TEXT REFERENCES vehicles(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','scheduled','in_progress','qc_check','complete','billed','cancelled')),
    scheduled_start TEXT,
    scheduled_end TEXT,
    actual_completion TEXT,
    assigned_agent_id TEXT REFERENCES agents(id),
    labor_hours REAL,
    parts_cost REAL,
    labor_cost REAL,
    total_cost REAL,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dealer_accounts (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    dealer_name TEXT NOT NULL,
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    dealer_code TEXT UNIQUE,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','suspended','pending')),
    commission_rate REAL DEFAULT 0,
    rebate_programs TEXT DEFAULT '[]',
    portal_access INTEGER DEFAULT 1,
    last_login TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS fleet_accounts (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    fleet_name TEXT NOT NULL,
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    fleet_size INTEGER DEFAULT 0,
    vehicle_types TEXT DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','pending')),
    contract_start TEXT,
    contract_end TEXT,
    volume_discount REAL DEFAULT 0,
    portal_access INTEGER DEFAULT 1,
    last_login TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS portal_requests (
    id TEXT PRIMARY KEY,
    business_id TEXT REFERENCES businesses(id),
    source_type TEXT NOT NULL CHECK(source_type IN ('dealer','fleet','consumer')),
    dealer_id TEXT REFERENCES dealer_accounts(id),
    fleet_id TEXT REFERENCES fleet_accounts(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_review','quoted','approved','in_progress','completed','cancelled')),
    vehicle_year INTEGER,
    vehicle_make TEXT,
    vehicle_model TEXT,
    services_requested TEXT DEFAULT '[]',
    notes TEXT,
    converted_to_lead_id TEXT REFERENCES leads(id),
    converted_to_quote_id TEXT REFERENCES quotes(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

COMMIT;
