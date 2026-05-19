-- PDB-002 Seed: Register 7 Real Workflows

BEGIN;

INSERT INTO workflows (id, name, slug, business_id, description, trigger_event, definition, status) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'Capital Upfitters Lead Intake', 'cu-lead-intake',
   'a0000000-0000-0000-0000-000000000002', 'Normalize, qualify, and quote a new lead',
   'lead_created',
   '[{"name":"Normalize Lead","agent":"intake","action":"normalize","timeout_ms":30000,"retry_count":2,"approval_required":false},{"name":"Qualify Lead","agent":"jeff","action":"qualify","timeout_ms":15000,"retry_count":2,"approval_required":false},{"name":"Draft Quote","agent":"estimator","action":"draft_quote","timeout_ms":60000,"retry_count":3,"approval_required":false},{"name":"Submit for Approval","agent":"approval-center","action":"submit_approval","timeout_ms":5000,"retry_count":0,"approval_required":true},{"name":"Send Quote to Client","agent":"sales","action":"send_quote","timeout_ms":15000,"retry_count":2,"approval_required":false}]'::jsonb,
   'active'),

  ('f0000000-0000-0000-0000-000000000002', 'Quote Draft Approval', 'cu-quote-approval',
   'a0000000-0000-0000-0000-000000000002', 'Approve or revise a drafted quote',
   'quote_drafted',
   '[{"name":"Calculate Margins","agent":"buffett","action":"calculate_margin","timeout_ms":10000,"retry_count":1,"approval_required":false},{"name":"Match Rebates","agent":"rebate-analyst","action":"match_rebates","timeout_ms":15000,"retry_count":2,"approval_required":false},{"name":"Submit to Approval Center","agent":"approval-center","action":"submit","timeout_ms":5000,"retry_count":0,"approval_required":true},{"name":"On Approval: Mark Ready","agent":"estimator","action":"mark_ready","timeout_ms":5000,"retry_count":1,"approval_required":false}]'::jsonb,
   'active'),

  ('f0000000-0000-0000-0000-000000000003', 'Dealer Work Request', 'up-dealer-request',
   'a0000000-0000-0000-0000-000000000003', 'Process dealer upfit work request via portal',
   'dealer_work_request',
   '[{"name":"Normalize Request","agent":"portal-intake","action":"normalize","timeout_ms":15000,"retry_count":2,"approval_required":false},{"name":"Check Vehicle Availability","agent":"fleet-tracker","action":"check_availability","timeout_ms":10000,"retry_count":1,"approval_required":false},{"name":"Assign Job Slot","agent":"scheduler","action":"assign_slot","timeout_ms":15000,"retry_count":2,"approval_required":false},{"name":"Confirm with Dealer","agent":"sales","action":"notify_dealer","timeout_ms":10000,"retry_count":2,"approval_required":false}]'::jsonb,
   'active'),

  ('f0000000-0000-0000-0000-000000000004', 'Fleet Job Status Update', 'cu-fleet-status',
   'a0000000-0000-0000-0000-000000000002', 'Update job status and notify parties',
   'job_status_change',
   '[{"name":"Log Status Change","agent":"fleet-tracker","action":"log_status","timeout_ms":5000,"retry_count":1,"approval_required":false},{"name":"Update CRM Timeline","agent":"crm-enrichment","action":"update_timeline","timeout_ms":10000,"retry_count":1,"approval_required":false},{"name":"Notify Client","agent":"follow-up","action":"notify_client","timeout_ms":15000,"retry_count":2,"approval_required":true},{"name":"If Complete: Trigger Invoice","agent":"buffett","action":"trigger_invoice","timeout_ms":10000,"retry_count":1,"approval_required":false}]'::jsonb,
   'active'),

  ('f0000000-0000-0000-0000-000000000005', 'SEO Page Generation Approval', 'cu-seo-content',
   'a0000000-0000-0000-0000-000000000002', 'Generate and publish SEO content',
   'seo_content_requested',
   '[{"name":"Scrape Competitors + Keywords","agent":"ray","action":"seo_research","timeout_ms":45000,"retry_count":3,"approval_required":false},{"name":"Draft SEO Content","agent":"gary","action":"draft_content","timeout_ms":60000,"retry_count":2,"approval_required":false},{"name":"Check Brand Consistency","agent":"steve","action":"brand_check","timeout_ms":15000,"retry_count":1,"approval_required":false},{"name":"Submit to Approval Center","agent":"approval-center","action":"submit","timeout_ms":5000,"retry_count":0,"approval_required":true},{"name":"Publish to Website","agent":"musk","action":"deploy","timeout_ms":30000,"retry_count":2,"approval_required":false}]'::jsonb,
   'active'),

  ('f0000000-0000-0000-0000-000000000006', 'Agent Skill Validation', 'agent-skill-validate',
   'a0000000-0000-0000-0000-000000000001', 'Validate agent has required capability',
   'skill_assigned',
   '[{"name":"Check Skill Forge Status","agent":"grove","action":"check_forge_status","timeout_ms":5000,"retry_count":1,"approval_required":false},{"name":"If Observed Only: Block Agent","agent":"grove","action":"block_agent","timeout_ms":5000,"retry_count":0,"approval_required":false},{"name":"Flag for Skill Build","agent":"approval-center","action":"submit_skill_request","timeout_ms":5000,"retry_count":0,"approval_required":true},{"name":"On Approval: Build Skill","agent":"rick","action":"build_skill","timeout_ms":300000,"retry_count":0,"approval_required":false}]'::jsonb,
   'active'),

  ('f0000000-0000-0000-0000-000000000007', 'Failed Vendor Lookup Retry', 'cu-vendor-retry',
   'a0000000-0000-0000-0000-000000000002', 'Handle vendor lookup failures with retry and escalation',
   'vendor_lookup_failed',
   '[{"name":"Log Failure","agent":"vendor","action":"log_failure","timeout_ms":5000,"retry_count":0,"approval_required":false},{"name":"Retry with Alternate Supplier","agent":"vendor","action":"retry_alternate","timeout_ms":30000,"retry_count":3,"approval_required":false},{"name":"If Alternate Succeeds: Log","agent":"vendor","action":"log_success","timeout_ms":5000,"retry_count":0,"approval_required":false},{"name":"If All Fail: Escalate to Ivan","agent":"approval-center","action":"escalate","timeout_ms":5000,"retry_count":0,"approval_required":true}]'::jsonb,
   'active');
ON CONFLICT (slug) DO NOTHING;

COMMIT;
