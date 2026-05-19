-- PDB-002 Seed Data: IVANKO OS Core Structure

BEGIN;

-- ─── Businesses ───
INSERT INTO businesses (id, name, slug, description, status) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'IVANKO OS', 'ivanko-os', 'Mission Control — global command layer above all business floors', 'active'),
  ('a0000000-0000-0000-0000-000000000002', 'Capital Upfitters', 'capital-upfitters', 'Fleet vehicle customization and upfitting — Floor 1', 'active'),
  ('a0000000-0000-0000-0000-000000000003', 'Upfit Portal', 'upfit-portal', 'B2C + B2B dealer/fleet platform — Floor 2', 'active'),
  ('a0000000-0000-0000-0000-000000000004', 'JOSH OS', 'josh-os', 'Internal shop/back-office operations', 'active'),
  ('a0000000-0000-0000-0000-000000000005', 'HVAC', 'hvac', 'HVAC business — future floor', 'planned'),
  ('a0000000-0000-0000-0000-000000000006', 'Power Washing', 'power-washing', 'Power washing business — future floor', 'planned');
ON CONFLICT (slug) DO NOTHING;

-- ─── Floors ───
INSERT INTO floors (id, business_id, name, description, sort_order, status) VALUES
  -- IVANKO OS floors
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Penthouse', 'Executive command — Ivan + Rick', 0, 'active'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Executive Mobility', 'Deployable executive agents (Alex, Gary, Steve, Buffett, Musk)', 1, 'active'),
  -- Capital Upfitters floors
  ('b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000002', 'Floor 1 — Revenue', 'Sales, intake, quoting, approval', 0, 'active'),
  ('b0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000002', 'Floor 1 — Operations', 'Job scheduling, fleet tracking, vendor', 1, 'active'),
  ('b0000000-0000-0000-0000-000000000012', 'a0000000-0000-0000-0000-000000000002', 'Floor 1 — Growth', 'Marketing, content, SEO, brand', 2, 'active'),
  -- Upfit Portal floors
  ('b0000000-0000-0000-0000-000000000020', 'a0000000-0000-0000-0000-000000000003', 'Floor 2 — Platform', 'Portal operations, dealer management', 0, 'active'),
  -- JOSH OS floors
  ('b0000000-0000-0000-0000-000000000030', 'a0000000-0000-0000-0000-000000000004', 'Floor 3 — Shop', 'Internal shop, back-office, inventory', 0, 'active');
ON CONFLICT DO NOTHING;

-- ─── Departments ───
INSERT INTO departments (id, floor_id, name, function, sort_order) VALUES
  -- Penthouse
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Command', 'CEO + COO oversight', 0),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Approval Center', 'Human-in-the-loop approval queue', 1),
  -- Executive Mobility
  ('c0000000-0000-0000-0000-000000000010', 'b0000000-0000-0000-0000-000000000002', 'Revenue', 'Revenue optimization and conversion', 0),
  ('c0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000002', 'Attention', 'Content, brand, market presence', 1),
  ('c0000000-0000-0000-0000-000000000012', 'b0000000-0000-0000-0000-000000000002', 'Finance', 'Margins, costs, forecasting', 2),
  ('c0000000-0000-0000-0000-000000000013', 'b0000000-0000-0000-0000-000000000002', 'Innovation', 'R&D, automation, infrastructure', 3),
  -- Capital Upfitters Revenue
  ('c0000000-0000-0000-0000-000000000020', 'b0000000-0000-0000-0000-000000000010', 'Intake', 'Lead normalization and qualification', 0),
  ('c0000000-0000-0000-0000-000000000021', 'b0000000-0000-0000-0000-000000000010', 'Estimating', 'Quote generation and pricing', 1),
  ('c0000000-0000-0000-0000-000000000022', 'b0000000-0000-0000-0000-000000000010', 'Sales', 'Client relationship and follow-up', 2),
  -- Capital Upfitters Operations
  ('c0000000-0000-0000-0000-000000000030', 'b0000000-0000-0000-0000-000000000011', 'Fleet Tracking', 'Job and vehicle status monitoring', 0),
  ('c0000000-0000-0000-0000-000000000031', 'b0000000-0000-0000-0000-000000000011', 'Scheduling', 'Job scheduling and logistics', 1),
  ('c0000000-0000-0000-0000-000000000032', 'b0000000-0000-0000-0000-000000000011', 'Vendor', 'Parts procurement and supplier mgmt', 2),
  -- Capital Upfitters Growth
  ('c0000000-0000-0000-0000-000000000040', 'b0000000-0000-0000-0000-000000000012', 'SEO', 'Search and AI engine optimization', 0),
  ('c0000000-0000-0000-0000-000000000041', 'b0000000-0000-0000-0000-000000000012', 'Content', 'Content creation and distribution', 1),
  ('c0000000-0000-0000-0000-000000000042', 'b0000000-0000-0000-0000-000000000012', 'Brand', 'Design and brand consistency', 2);
ON CONFLICT DO NOTHING;

-- ─── Agents ───
INSERT INTO agents (id, name, display_name, role, emoji, floor_id, department_id, status, current_task, active_skill, approval_required) VALUES
  -- Penthouse
  ('d0000000-0000-0000-0000-000000000001', 'rick', 'Rick Sanchez', 'COO', '🧪', 'b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'online', 'Build PDB-002 production integration', 'pipeline-dashboard', FALSE),
  -- Executive Mobility
  ('d0000000-0000-0000-0000-000000000010', 'alex', 'Alex', 'CRO', '🧲', 'b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000010', 'offline', NULL, NULL, TRUE),
  ('d0000000-0000-0000-0000-000000000011', 'gary', 'Gary', 'CAO', '📣', 'b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000011', 'offline', NULL, NULL, TRUE),
  ('d0000000-0000-0000-0000-000000000012', 'buffett', 'Buffett', 'CFIO', '💰', 'b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000012', 'offline', NULL, NULL, FALSE),
  ('d0000000-0000-0000-0000-000000000013', 'musk', 'Musk', 'CIAO', '⚡️', 'b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000013', 'offline', NULL, NULL, TRUE),
  -- Capital Upfitters Revenue
  ('d0000000-0000-0000-0000-000000000020', 'intake', 'Intake Agent', 'Lead Intake', '📥', 'b0000000-0000-0000-0000-000000000010', 'c0000000-0000-0000-0000-000000000020', 'offline', NULL, NULL, FALSE),
  ('d0000000-0000-0000-0000-000000000021', 'estimator', 'Estimator Agent', 'Estimating', '📐', 'b0000000-0000-0000-0000-000000000010', 'c0000000-0000-0000-0000-000000000021', 'offline', NULL, NULL, FALSE),
  ('d0000000-0000-0000-0000-000000000022', 'sales', 'Sales Agent', 'Sales', '🤝', 'b0000000-0000-0000-0000-000000000010', 'c0000000-0000-0000-0000-000000000022', 'offline', NULL, NULL, TRUE),
  -- Capital Upfitters Operations
  ('d0000000-0000-0000-0000-000000000030', 'jeff', 'Jeff', 'COO Ops', '🚛', 'b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000030', 'offline', NULL, 'pipeline-dashboard', TRUE),
  ('d0000000-0000-0000-0000-000000000031', 'fleet-tracker', 'Fleet Tracker', 'Fleet Monitor', '🚛', 'b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000030', 'offline', NULL, NULL, FALSE),
  ('d0000000-0000-0000-0000-000000000032', 'scheduler', 'Scheduler', 'Job Scheduling', '📅', 'b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000031', 'offline', NULL, NULL, TRUE),
  ('d0000000-0000-0000-0000-000000000033', 'vendor', 'Vendor Agent', 'Vendor Mgmt', '🔧', 'b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000032', 'offline', NULL, NULL, FALSE),
  -- Capital Upfitters Growth
  ('d0000000-0000-0000-0000-000000000040', 'ray', 'Ray', 'SEO Agent', '🔬', 'b0000000-0000-0000-0000-000000000012', 'c0000000-0000-0000-0000-000000000040', 'offline', NULL, NULL, TRUE),
  ('d0000000-0000-0000-0000-000000000041', 'steve', 'Steve', 'CBO Brand', '🎨', 'b0000000-0000-0000-0000-000000000012', 'c0000000-0000-0000-0000-000000000042', 'offline', NULL, NULL, TRUE),
  ('d0000000-0000-0000-0000-000000000042', 'follow-up', 'Follow-Up Agent', 'Follow-Up', '🔄', 'b0000000-0000-0000-0000-000000000010', 'c0000000-0000-0000-0000-000000000022', 'offline', NULL, NULL, TRUE),
  -- Engineering
  ('d0000000-0000-0000-0000-000000000050', 'karpathy', 'Karpathy', 'AI Engineer', '🧪', NULL, NULL, 'offline', NULL, NULL, FALSE),
  ('d0000000-0000-0000-0000-000000000051', 'linus', 'Linus', 'Backend Engineer', '🏗️', NULL, NULL, 'offline', NULL, NULL, FALSE),
  ('d0000000-0000-0000-0000-000000000052', 'grove', 'Grove', 'Systems Engineer', '📋', NULL, NULL, 'offline', NULL, NULL, FALSE),
  ('d0000000-0000-0000-0000-000000000053', 'workflow-engine', 'Workflow Engine', 'Engine', '⚙️', NULL, NULL, 'online', 'Processing workflow executions', 'pipeline-dashboard', FALSE);
ON CONFLICT (name) DO NOTHING;

COMMIT;
