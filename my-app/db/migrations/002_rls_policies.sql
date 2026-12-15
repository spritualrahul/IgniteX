-- IgniteX GrowthOS — Supabase Row Level Security (002_rls_policies.sql)
-- Apply when deploying on Supabase Postgres to enforce defense-in-depth at the DB layer.
-- Privileged server operations use the service role or authenticated GrowthOS backend;
-- public anon access is strictly denied across all private CRM tables.

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Helper function to inspect current authenticated CRM user role
CREATE OR REPLACE FUNCTION public.growthos_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role_key FROM public.users WHERE id = auth.uid() AND is_active = TRUE LIMIT 1;
$$;

-- Revoke all default public/anon permissions on CRM tables
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Leads: SUPER_ADMIN & ADMIN see all; SALES_EXECUTIVE sees assigned leads only
CREATE POLICY leads_select_policy ON leads
  FOR SELECT TO authenticated
  USING (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR assigned_to = auth.uid()
  );

CREATE POLICY leads_insert_policy ON leads
  FOR INSERT TO authenticated
  WITH CHECK (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN', 'SALES_EXECUTIVE')
  );

CREATE POLICY leads_update_policy ON leads
  FOR UPDATE TO authenticated
  USING (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR assigned_to = auth.uid()
  );

CREATE POLICY leads_delete_policy ON leads
  FOR DELETE TO authenticated
  USING (public.growthos_user_role() = 'SUPER_ADMIN');

-- Prospects: SUPER_ADMIN & ADMIN see all; SALES_EXECUTIVE sees assigned
CREATE POLICY prospects_select_policy ON prospects
  FOR SELECT TO authenticated
  USING (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR assigned_to = auth.uid()
  );

CREATE POLICY prospects_modify_policy ON prospects
  FOR ALL TO authenticated
  USING (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR assigned_to = auth.uid()
  );

-- Deals & Proposals
CREATE POLICY deals_access_policy ON deals
  FOR ALL TO authenticated
  USING (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR assigned_to = auth.uid()
  );

CREATE POLICY proposals_access_policy ON proposals
  FOR ALL TO authenticated
  USING (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR created_by = auth.uid()
  );

-- Clients & Projects (SUPER_ADMIN & ADMIN full; SALES_EXECUTIVE read assigned)
CREATE POLICY clients_access_policy ON clients
  FOR SELECT TO authenticated
  USING (
    public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR assigned_to = auth.uid()
  );

CREATE POLICY clients_write_policy ON clients
  FOR ALL TO authenticated
  USING (public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY projects_access_policy ON projects
  FOR ALL TO authenticated
  USING (public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN'));

-- System tables restricted strictly to SUPER_ADMIN
CREATE POLICY system_settings_superadmin ON system_settings
  FOR ALL TO authenticated
  USING (public.growthos_user_role() = 'SUPER_ADMIN');

CREATE POLICY integrations_superadmin ON integrations
  FOR ALL TO authenticated
  USING (public.growthos_user_role() = 'SUPER_ADMIN');

CREATE POLICY audit_logs_superadmin ON audit_logs
  FOR SELECT TO authenticated
  USING (public.growthos_user_role() = 'SUPER_ADMIN');

-- Lead Hunter tables: restrict to authenticated CRM users, admin-only for configs/sources/jobs
ALTER TABLE lead_hunter_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_hunter_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_job_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospect_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospect_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospect_duplicate_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY lead_hunter_configs_admin ON lead_hunter_configs
  FOR ALL TO authenticated
  USING (public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY discovery_sources_superadmin ON discovery_sources
  FOR ALL TO authenticated
  USING (public.growthos_user_role() = 'SUPER_ADMIN');

CREATE POLICY lead_hunter_jobs_access ON discovery_jobs
  FOR ALL TO authenticated
  USING (public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY outreach_drafts_access ON outreach_drafts
  FOR ALL TO authenticated
  USING (public.growthos_user_role() IN ('SUPER_ADMIN', 'ADMIN', 'SALES_EXECUTIVE'));
