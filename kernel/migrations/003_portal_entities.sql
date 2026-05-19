-- PDB-002 Migration 003: Portal — Upfit Portal & Dealer/Fleet Accounts

BEGIN;

-- ─── Dealer Accounts ───
CREATE TABLE IF NOT EXISTS dealer_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id),
    dealer_name TEXT NOT NULL,
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    dealer_code TEXT UNIQUE,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','suspended','pending')),
    commission_rate NUMERIC(5,2) DEFAULT 0,
    rebate_programs JSONB DEFAULT '[]',
    portal_access BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Fleet Accounts ───
CREATE TABLE IF NOT EXISTS fleet_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id),
    fleet_name TEXT NOT NULL,
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    fleet_size INT DEFAULT 0,
    vehicle_types TEXT[] DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','pending')),
    contract_start TIMESTAMPTZ,
    contract_end TIMESTAMPTZ,
    volume_discount NUMERIC(5,2) DEFAULT 0,
    portal_access BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Portal Requests (from Upfit Portal) ───
CREATE TABLE IF NOT EXISTS portal_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id),
    source_type TEXT NOT NULL CHECK(source_type IN ('dealer','fleet','consumer')),
    dealer_id UUID REFERENCES dealer_accounts(id),
    fleet_id UUID REFERENCES fleet_accounts(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_review','quoted','approved','in_progress','completed','cancelled')),
    vehicle_year INT,
    vehicle_make TEXT,
    vehicle_model TEXT,
    services_requested TEXT[] DEFAULT '{}',
    notes TEXT,
    converted_to_lead_id UUID REFERENCES leads(id),
    converted_to_quote_id UUID REFERENCES quotes(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
