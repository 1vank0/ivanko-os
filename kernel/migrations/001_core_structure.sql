-- PDB-002 Migration 001: Core IVANKO OS Structure
-- Businesses → Floors → Departments → Agents

BEGIN;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Businesses ───
CREATE TABLE IF NOT EXISTS businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','sandbox','planned','archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Floors ───
CREATE TABLE IF NOT EXISTS floors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','planned')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Departments ───
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    floor_id UUID NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    function TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Agents ───
CREATE TABLE IF NOT EXISTS agents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    display_name TEXT,
    role TEXT NOT NULL,
    emoji TEXT,
    floor_id UUID REFERENCES floors(id),
    department_id UUID REFERENCES departments(id),
    status TEXT NOT NULL DEFAULT 'offline' CHECK(status IN ('online','busy','offline','error')),
    current_task TEXT,
    active_skill TEXT,
    last_heartbeat TIMESTAMPTZ,
    last_success TEXT,
    last_failure TEXT,
    approval_required BOOLEAN NOT NULL DEFAULT FALSE,
    config JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Skills (Skill Forge) ───
CREATE TABLE IF NOT EXISTS skills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    forge_status TEXT NOT NULL DEFAULT 'observed_only' 
        CHECK(forge_status IN ('observed_only','parsed','simulated','sandbox_operational','production_operational')),
    source TEXT NOT NULL DEFAULT 'custom' CHECK(source IN ('skool','clawhub','custom','workspace')),
    source_url TEXT,
    assigned_agents TEXT[] DEFAULT '{}',
    artifacts TEXT[] DEFAULT '{}',
    build_ticket TEXT,
    last_validated TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Workflow Definitions ───
CREATE TABLE IF NOT EXISTS workflows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    business_id UUID REFERENCES businesses(id),
    description TEXT,
    trigger_event TEXT NOT NULL,
    definition JSONB NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','deprecated')),
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Workflow Runs ───
CREATE TABLE IF NOT EXISTS workflow_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflows(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','completed','failed','retrying','cancelled')),
    trigger_entity TEXT,
    trigger_id TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    error TEXT,
    retry_count INT NOT NULL DEFAULT 0,
    max_retries INT NOT NULL DEFAULT 3,
    triggered_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Workflow Steps ───
CREATE TABLE IF NOT EXISTS workflow_steps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    run_id UUID NOT NULL REFERENCES workflow_runs(id) ON DELETE CASCADE,
    step_name TEXT NOT NULL,
    step_order INT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','completed','failed','skipped')),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    error TEXT,
    output JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Approvals ───
CREATE TABLE IF NOT EXISTS approvals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT NOT NULL CHECK(type IN ('quote','message','task','workflow','agent','skill','vendor','lead')),
    business_id UUID REFERENCES businesses(id),
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    summary TEXT,
    detail TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','revised')),
    risk TEXT NOT NULL DEFAULT 'low' CHECK(risk IN ('low','medium','high')),
    submitted_by TEXT NOT NULL,
    submitted_agent_id UUID REFERENCES agents(id),
    resolved_by TEXT,
    workflow_run_id UUID REFERENCES workflow_runs(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- ─── Audit Log ───
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    business_id UUID REFERENCES businesses(id),
    agent_id UUID REFERENCES agents(id),
    workflow_run_id UUID REFERENCES workflow_runs(id),
    details TEXT,
    metadata JSONB DEFAULT '{}'
);

-- ─── Memory Events ───
CREATE TABLE IF NOT EXISTS memory_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id UUID REFERENCES agents(id),
    event_type TEXT NOT NULL,
    summary TEXT,
    content TEXT,
    source TEXT,
    embedding REAL[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
