-- PDB-002 Migration 002: CRM — Capital Upfitters Business Entities

BEGIN;

-- ─── Leads ───
CREATE TABLE IF NOT EXISTS leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id),
    source TEXT NOT NULL CHECK(source IN ('website','email','phone','dealer_portal','manual','referral','other')),
    status TEXT NOT NULL DEFAULT 'raw' CHECK(status IN ('raw','normalized','qualified','quoted','converted','lost','archived')),
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    company_name TEXT,
    notes TEXT,
    confidence_score INT CHECK(confidence_score BETWEEN 0 AND 100),
    assigned_agent_id UUID REFERENCES agents(id),
    converted_to_customer_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Customers ───
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id),
    lead_id UUID REFERENCES leads(id),
    type TEXT NOT NULL CHECK(type IN ('individual','fleet_operator','dealer','fleet_owner')),
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company TEXT,
    address TEXT,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','past')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Vehicles ───
CREATE TABLE IF NOT EXISTS vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES customers(id),
    year INT,
    make TEXT,
    model TEXT,
    trim TEXT,
    vin TEXT,
    mileage INT,
    license_plate TEXT,
    color TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Quotes ───
CREATE TABLE IF NOT EXISTS quotes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id),
    lead_id UUID REFERENCES leads(id),
    customer_id UUID REFERENCES customers(id),
    vehicle_id UUID REFERENCES vehicles(id),
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending_approval','approved','sent','accepted','rejected','revised')),
    subtotal NUMERIC(10,2) DEFAULT 0,
    margin_percent NUMERIC(5,2),
    margin_dollar NUMERIC(10,2),
    tax NUMERIC(10,2) DEFAULT 0,
    total NUMERIC(10,2) DEFAULT 0,
    line_items JSONB DEFAULT '[]',
    assumptions TEXT[] DEFAULT '{}',
    drafted_by UUID REFERENCES agents(id),
    approved_by TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Jobs ───
CREATE TABLE IF NOT EXISTS jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id),
    quote_id UUID REFERENCES quotes(id),
    customer_id UUID REFERENCES customers(id),
    vehicle_id UUID REFERENCES vehicles(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','scheduled','in_progress','qc_check','complete','billed','cancelled')),
    scheduled_start TIMESTAMPTZ,
    scheduled_end TIMESTAMPTZ,
    actual_completion TIMESTAMPTZ,
    assigned_agent_id UUID REFERENCES agents(id),
    labor_hours NUMERIC(6,2),
    parts_cost NUMERIC(10,2),
    labor_cost NUMERIC(10,2),
    total_cost NUMERIC(10,2),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
