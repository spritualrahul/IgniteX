-- IgniteX GrowthOS — Automated Lead Generation Engine ("Lead Hunter") Migration (003_lead_hunter.sql)
-- Safe, idempotent migration extending existing prospects and adding Lead Hunter tables.

-- ============================================================================
-- 1. EXTEND EXISTING PROSPECTS TABLE
-- ============================================================================

ALTER TABLE prospects ADD COLUMN IF NOT EXISTS state VARCHAR(120);
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS country VARCHAR(120) DEFAULT 'India';
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS discovery_source VARCHAR(64);
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS source_record_id VARCHAR(255);
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS normalized_domain VARCHAR(255);
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS discovered_at TIMESTAMPTZ;
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS last_researched_at TIMESTAMPTZ;
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS ai_score INTEGER;
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS ai_qualification VARCHAR(40);
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS recommended_service VARCHAR(160);
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS opportunity_explanation TEXT;
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS research_confidence VARCHAR(24);
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS outreach_status VARCHAR(40) DEFAULT 'None';
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS campaign_id UUID;
ALTER TABLE prospects ADD COLUMN IF NOT EXISTS website_audit_json JSONB;

CREATE INDEX IF NOT EXISTS idx_prospects_domain ON prospects(LOWER(normalized_domain));
CREATE INDEX IF NOT EXISTS idx_prospects_source_record ON prospects(discovery_source, source_record_id);
CREATE INDEX IF NOT EXISTS idx_prospects_ai_score ON prospects(ai_score DESC);
CREATE INDEX IF NOT EXISTS idx_prospects_campaign ON prospects(campaign_id);

-- ============================================================================
-- 2. LEAD HUNTER CONFIGURATION & DISCOVERY SOURCES
-- ============================================================================

CREATE TABLE IF NOT EXISTS lead_hunter_configs (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL DEFAULT 'Default Lead Hunter Config',
  is_automation_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  schedule_cron VARCHAR(64) NOT NULL DEFAULT '30 2 * * *', -- 08:00 AM IST
  schedule_label VARCHAR(80) NOT NULL DEFAULT '08:00 AM IST',
  target_countries_json JSONB NOT NULL DEFAULT '["India"]'::jsonb,
  target_states_json JSONB NOT NULL DEFAULT '["Jharkhand"]'::jsonb,
  target_cities_json JSONB NOT NULL DEFAULT '["Jamshedpur","Ranchi","Dhanbad","Bokaro"]'::jsonb,
  target_industries_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_services_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  website_required BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_tech_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_opportunity_score INTEGER NOT NULL DEFAULT 60,
  daily_discovery_limit INTEGER NOT NULL DEFAULT 25,
  exclude_existing_prospects BOOLEAN NOT NULL DEFAULT TRUE,
  exclude_existing_clients BOOLEAN NOT NULL DEFAULT TRUE,
  exclude_dnc BOOLEAN NOT NULL DEFAULT TRUE,
  ai_provider VARCHAR(40) NOT NULL DEFAULT 'gemini',
  research_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  require_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
  scoring_weights_json JSONB NOT NULL DEFAULT '{"serviceRelevance":25,"websiteOpportunity":25,"seoOpportunity":20,"businessSuitability":15,"contactability":10,"locationSuitability":5}'::jsonb,
  notify_email VARCHAR(255),
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS discovery_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  provider_type VARCHAR(40) NOT NULL, -- manual | csv | json_feed | official_api
  description TEXT,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  requires_subscription BOOLEAN NOT NULL DEFAULT FALSE,
  endpoint_url TEXT,
  rate_limit_per_day INTEGER NOT NULL DEFAULT 100,
  daily_usage_count INTEGER NOT NULL DEFAULT 0,
  last_usage_date VARCHAR(16),
  last_sync_at TIMESTAMPTZ,
  last_error TEXT,
  env_vars_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lead_hunter_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(180) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Active', -- Active | Paused | Completed
  target_cities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_industries_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_services_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_keys_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  daily_limit INTEGER NOT NULL DEFAULT 25,
  total_discovered INTEGER NOT NULL DEFAULT 0,
  total_qualified INTEGER NOT NULL DEFAULT 0,
  last_run_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. DISCOVERY JOBS, LOGS & USAGE TRACKING
-- ============================================================================

CREATE TABLE IF NOT EXISTS discovery_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES lead_hunter_campaigns(id) ON DELETE SET NULL,
  source_key VARCHAR(64) NOT NULL,
  trigger_type VARCHAR(32) NOT NULL DEFAULT 'manual', -- manual | cron | retry
  status VARCHAR(32) NOT NULL DEFAULT 'Queued', -- Queued | Running | Completed | Failed | Paused
  idempotency_key VARCHAR(160) UNIQUE,
  discovered_count INTEGER NOT NULL DEFAULT 0,
  duplicate_count INTEGER NOT NULL DEFAULT 0,
  researched_count INTEGER NOT NULL DEFAULT 0,
  qualified_count INTEGER NOT NULL DEFAULT 0,
  draft_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  retried_from_job_id UUID REFERENCES discovery_jobs(id) ON DELETE SET NULL,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discovery_jobs_created ON discovery_jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_discovery_jobs_status ON discovery_jobs(status);

CREATE TABLE IF NOT EXISTS discovery_job_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES discovery_jobs(id) ON DELETE CASCADE,
  level VARCHAR(16) NOT NULL DEFAULT 'info', -- info | warn | error
  step VARCHAR(64) NOT NULL,
  message TEXT NOT NULL,
  metadata_json JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discovery_job_logs_job ON discovery_job_logs(job_id, created_at ASC);

CREATE TABLE IF NOT EXISTS discovery_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_key VARCHAR(64) NOT NULL,
  job_id UUID REFERENCES discovery_jobs(id) ON DELETE SET NULL,
  usage_date VARCHAR(16) NOT NULL,
  requests_count INTEGER NOT NULL DEFAULT 0,
  records_fetched INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discovery_usage_date ON discovery_usage_logs(source_key, usage_date DESC);

-- ============================================================================
-- 4. WEBSITE AUDITS, AI RESEARCH, SCORES & DUPLICATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS website_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  website_url TEXT NOT NULL,
  is_accessible BOOLEAN NOT NULL DEFAULT FALSE,
  http_status INTEGER,
  uses_https BOOLEAN NOT NULL DEFAULT FALSE,
  response_time_ms INTEGER,
  mobile_viewport BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT,
  meta_description TEXT,
  h1_count INTEGER NOT NULL DEFAULT 0,
  robots_allowed BOOLEAN NOT NULL DEFAULT TRUE,
  has_sitemap BOOLEAN NOT NULL DEFAULT FALSE,
  has_robots_txt BOOLEAN NOT NULL DEFAULT FALSE,
  has_structured_data BOOLEAN NOT NULL DEFAULT FALSE,
  has_contact_info BOOLEAN NOT NULL DEFAULT FALSE,
  has_cta BOOLEAN NOT NULL DEFAULT FALSE,
  detected_tech_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  findings_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  audit_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_website_audits_prospect ON website_audits(prospect_id, audit_timestamp DESC);

CREATE TABLE IF NOT EXISTS prospect_research (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  job_id UUID REFERENCES discovery_jobs(id) ON DELETE SET NULL,
  business_summary TEXT,
  customer_profile TEXT,
  identified_needs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  website_weaknesses_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  seo_opportunities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  marketing_opportunities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_services_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggested_approach TEXT,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'Low',
  qualification_explanation TEXT,
  uncertain_flags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_provider VARCHAR(40),
  ai_model VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prospect_research_prospect ON prospect_research(prospect_id, created_at DESC);

CREATE TABLE IF NOT EXISTS prospect_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  total_score INTEGER NOT NULL DEFAULT 0,
  category VARCHAR(40) NOT NULL, -- High opportunity | Medium opportunity | Low opportunity | Not qualified
  service_relevance_score INTEGER NOT NULL DEFAULT 0,
  website_opportunity_score INTEGER NOT NULL DEFAULT 0,
  seo_opportunity_score INTEGER NOT NULL DEFAULT 0,
  business_suitability_score INTEGER NOT NULL DEFAULT 0,
  contactability_score INTEGER NOT NULL DEFAULT 0,
  location_suitability_score INTEGER NOT NULL DEFAULT 0,
  evidence_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  uncertain_review_required BOOLEAN NOT NULL DEFAULT TRUE,
  scored_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prospect_scores_prospect ON prospect_scores(prospect_id, scored_at DESC);

CREATE TABLE IF NOT EXISTS prospect_duplicate_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incoming_name VARCHAR(200) NOT NULL,
  incoming_domain VARCHAR(255),
  incoming_email VARCHAR(255),
  incoming_phone VARCHAR(40),
  source_key VARCHAR(64) NOT NULL,
  source_record_id VARCHAR(255),
  existing_prospect_id UUID REFERENCES prospects(id) ON DELETE CASCADE,
  existing_client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  match_reason VARCHAR(120) NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  resolution_status VARCHAR(24) NOT NULL DEFAULT 'Pending', -- Pending | Merged | Dismissed
  resolved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. PERSONALIZED OUTREACH DRAFTS (HUMAN APPROVAL REQUIRED)
-- ============================================================================

CREATE TABLE IF NOT EXISTS outreach_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  channel VARCHAR(24) NOT NULL DEFAULT 'email', -- email | whatsapp
  draft_type VARCHAR(64) NOT NULL DEFAULT 'business_intro', -- business_intro | website_redesign | seo_audit | digital_marketing | ai_automation
  subject VARCHAR(240),
  body TEXT NOT NULL,
  personalized_points_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_service VARCHAR(160),
  approval_status VARCHAR(32) NOT NULL DEFAULT 'Pending Approval', -- Pending Approval | Approved | Rejected | Sent
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  recipient_address VARCHAR(255),
  sent_at TIMESTAMPTZ,
  sent_by UUID REFERENCES users(id) ON DELETE SET NULL,
  provider_message_id VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outreach_drafts_prospect ON outreach_drafts(prospect_id);
CREATE INDEX IF NOT EXISTS idx_outreach_drafts_status ON outreach_drafts(approval_status);
