import { Pool, type PoolClient } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  DEFAULT_SCORING_WEIGHTS,
  LEAD_HUNTER_DEFAULT_CITIES,
  LEAD_HUNTER_DEFAULT_INDUSTRIES,
  LEAD_HUNTER_SERVICES,
  LEAD_SOURCES_SEED,
  ROLE_PERMISSIONS,
} from './types';

export type SqlParam = string | number | boolean | null | undefined;

export interface DbExecutor {
  query<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | null>;
  execute(sql: string, params?: SqlParam[]): Promise<{ changes: number }>;
}

const SQLITE_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  permissions_json TEXT NOT NULL DEFAULT '[]',
  is_system INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role_key TEXT NOT NULL REFERENCES roles(key) ON UPDATE CASCADE,
  phone TEXT,
  title TEXT,
  avatar_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role_key TEXT NOT NULL REFERENCES roles(key),
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS login_history (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  status TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lead_sources (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  lead_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  company_name TEXT,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  alternate_phone TEXT,
  website_url TEXT,
  industry TEXT,
  location TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'India',
  interested_service TEXT,
  estimated_budget TEXT,
  expected_timeline TEXT,
  source_key TEXT NOT NULL REFERENCES lead_sources(key),
  source_page TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  enquiry_type TEXT,
  form_payload_json TEXT,
  priority TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'New',
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  last_contacted_at TEXT,
  next_follow_up_at TEXT,
  notes TEXT,
  consent_given INTEGER NOT NULL DEFAULT 0,
  consent_timestamp TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  archived_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source_key);
CREATE INDEX IF NOT EXISTS idx_leads_assigned ON leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);

CREATE TABLE IF NOT EXISTS prospects (
  id TEXT PRIMARY KEY,
  prospect_code TEXT NOT NULL UNIQUE,
  business_name TEXT NOT NULL,
  industry TEXT,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  location TEXT,
  city TEXT,
  address TEXT,
  google_business_url TEXT,
  linkedin_url TEXT,
  instagram_url TEXT,
  website_status TEXT,
  website_quality TEXT,
  seo_opportunity TEXT,
  marketing_opportunity TEXT,
  potential_services TEXT,
  estimated_value REAL DEFAULT 0,
  source TEXT,
  research_notes TEXT,
  status TEXT NOT NULL DEFAULT 'Not Contacted',
  do_not_contact INTEGER NOT NULL DEFAULT 0,
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  last_outreach_at TEXT,
  next_outreach_at TEXT,
  converted_lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
  state TEXT,
  country TEXT DEFAULT 'India',
  discovery_source TEXT,
  source_record_id TEXT,
  normalized_domain TEXT,
  discovered_at TEXT,
  last_researched_at TEXT,
  ai_score INTEGER,
  ai_qualification TEXT,
  recommended_service TEXT,
  opportunity_explanation TEXT,
  research_confidence TEXT,
  outreach_status TEXT DEFAULT 'None',
  campaign_id TEXT,
  website_audit_json TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  client_code TEXT NOT NULL UNIQUE,
  lead_id TEXT UNIQUE REFERENCES leads(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  alternate_phone TEXT,
  website_url TEXT,
  industry TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'India',
  services_purchased TEXT,
  contract_value REAL NOT NULL DEFAULT 0,
  payment_terms TEXT,
  start_date TEXT,
  status TEXT NOT NULL DEFAULT 'Active',
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  important_dates_json TEXT DEFAULT '[]',
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES clients(id) ON DELETE CASCADE,
  lead_id TEXT REFERENCES leads(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role_title TEXT,
  email TEXT,
  phone TEXT,
  is_primary INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY,
  deal_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  stage TEXT NOT NULL DEFAULT 'New Enquiry',
  value REAL NOT NULL DEFAULT 0,
  probability INTEGER NOT NULL DEFAULT 10,
  weighted_value REAL NOT NULL DEFAULT 0,
  expected_close_date TEXT,
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  loss_reason TEXT,
  notes TEXT,
  closed_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS proposals (
  id TEXT PRIMARY KEY,
  proposal_code TEXT NOT NULL UNIQUE,
  lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
  deal_id TEXT REFERENCES deals(id) ON DELETE SET NULL,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  company_name TEXT,
  client_email TEXT,
  client_phone TEXT,
  service TEXT NOT NULL,
  project_title TEXT NOT NULL,
  description TEXT,
  scope_of_work TEXT,
  deliverables_json TEXT DEFAULT '[]',
  timeline TEXT,
  subtotal REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 18,
  tax_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_milestones_json TEXT DEFAULT '[]',
  terms_conditions TEXT,
  valid_until TEXT,
  status TEXT NOT NULL DEFAULT 'Draft',
  version INTEGER NOT NULL DEFAULT 1,
  parent_proposal_id TEXT REFERENCES proposals(id) ON DELETE SET NULL,
  sent_at TEXT,
  responded_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS proposal_items (
  id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  quantity REAL NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  project_code TEXT NOT NULL UNIQUE,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  deal_id TEXT REFERENCES deals(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  service_category TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'Not Started',
  start_date TEXT,
  expected_completion TEXT,
  actual_completion TEXT,
  project_value REAL NOT NULL DEFAULT 0,
  progress INTEGER NOT NULL DEFAULT 0,
  assigned_team_json TEXT DEFAULT '[]',
  notes TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS project_tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'Todo',
  priority TEXT NOT NULL DEFAULT 'Medium',
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  due_date TEXT,
  completed_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS client_payments (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'Paid',
  payment_date TEXT NOT NULL,
  method TEXT,
  reference TEXT,
  notes TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS follow_ups (
  id TEXT PRIMARY KEY,
  lead_id TEXT REFERENCES leads(id) ON DELETE CASCADE,
  prospect_id TEXT REFERENCES prospects(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES clients(id) ON DELETE CASCADE,
  deal_id TEXT REFERENCES deals(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date TEXT NOT NULL,
  due_time TEXT,
  follow_up_type TEXT NOT NULL DEFAULT 'Phone Call',
  priority TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Scheduled',
  outcome_notes TEXT,
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  related_type TEXT,
  related_id TEXT,
  priority TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Pending',
  due_date TEXT,
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  metadata_json TEXT DEFAULT '{}',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attachments (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  storage_url TEXT,
  content_base64 TEXT,
  uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link_url TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS email_logs (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL,
  error_message TEXT,
  related_type TEXT,
  related_id TEXT,
  metadata_json TEXT DEFAULT '{}',
  sent_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS integrations (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 0,
  config_json TEXT DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'not_configured',
  last_error TEXT,
  last_checked_at TEXT,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS automation_rules (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  trigger_event TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  config_json TEXT DEFAULT '{}',
  last_triggered_at TEXT,
  execution_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  user_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json TEXT DEFAULT '{}',
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS import_jobs (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  imported_rows INTEGER NOT NULL DEFAULT 0,
  skipped_rows INTEGER NOT NULL DEFAULT 0,
  error_rows INTEGER NOT NULL DEFAULT 0,
  errors_json TEXT DEFAULT '[]',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL DEFAULT '{}',
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lead_hunter_configs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Default Lead Hunter Config',
  is_automation_enabled INTEGER NOT NULL DEFAULT 0,
  schedule_cron TEXT NOT NULL DEFAULT '30 2 * * *',
  schedule_label TEXT NOT NULL DEFAULT '08:00 AM IST',
  target_countries_json TEXT NOT NULL DEFAULT '["India"]',
  target_states_json TEXT NOT NULL DEFAULT '["Jharkhand"]',
  target_cities_json TEXT NOT NULL DEFAULT '["Jamshedpur","Ranchi","Dhanbad","Bokaro"]',
  target_industries_json TEXT NOT NULL DEFAULT '[]',
  target_services_json TEXT NOT NULL DEFAULT '[]',
  website_required INTEGER NOT NULL DEFAULT 0,
  preferred_tech_json TEXT NOT NULL DEFAULT '[]',
  min_opportunity_score INTEGER NOT NULL DEFAULT 60,
  daily_discovery_limit INTEGER NOT NULL DEFAULT 25,
  exclude_existing_prospects INTEGER NOT NULL DEFAULT 1,
  exclude_existing_clients INTEGER NOT NULL DEFAULT 1,
  exclude_dnc INTEGER NOT NULL DEFAULT 1,
  ai_provider TEXT NOT NULL DEFAULT 'gemini',
  research_enabled INTEGER NOT NULL DEFAULT 1,
  require_human_approval INTEGER NOT NULL DEFAULT 1,
  scoring_weights_json TEXT NOT NULL DEFAULT '{}',
  notify_email TEXT,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS discovery_sources (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  provider_type TEXT NOT NULL,
  description TEXT,
  is_enabled INTEGER NOT NULL DEFAULT 0,
  requires_subscription INTEGER NOT NULL DEFAULT 0,
  endpoint_url TEXT,
  rate_limit_per_day INTEGER NOT NULL DEFAULT 100,
  daily_usage_count INTEGER NOT NULL DEFAULT 0,
  last_usage_date TEXT,
  last_sync_at TEXT,
  last_error TEXT,
  env_vars_json TEXT NOT NULL DEFAULT '[]',
  config_json TEXT NOT NULL DEFAULT '{}',
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lead_hunter_campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  target_cities_json TEXT NOT NULL DEFAULT '[]',
  target_industries_json TEXT NOT NULL DEFAULT '[]',
  target_services_json TEXT NOT NULL DEFAULT '[]',
  source_keys_json TEXT NOT NULL DEFAULT '[]',
  daily_limit INTEGER NOT NULL DEFAULT 25,
  total_discovered INTEGER NOT NULL DEFAULT 0,
  total_qualified INTEGER NOT NULL DEFAULT 0,
  last_run_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS discovery_jobs (
  id TEXT PRIMARY KEY,
  campaign_id TEXT REFERENCES lead_hunter_campaigns(id) ON DELETE SET NULL,
  source_key TEXT NOT NULL,
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'Queued',
  idempotency_key TEXT UNIQUE,
  discovered_count INTEGER NOT NULL DEFAULT 0,
  duplicate_count INTEGER NOT NULL DEFAULT 0,
  researched_count INTEGER NOT NULL DEFAULT 0,
  qualified_count INTEGER NOT NULL DEFAULT 0,
  draft_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TEXT,
  completed_at TEXT,
  retried_from_job_id TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS discovery_job_logs (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES discovery_jobs(id) ON DELETE CASCADE,
  level TEXT NOT NULL DEFAULT 'info',
  step TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS discovery_usage_logs (
  id TEXT PRIMARY KEY,
  source_key TEXT NOT NULL,
  job_id TEXT REFERENCES discovery_jobs(id) ON DELETE SET NULL,
  usage_date TEXT NOT NULL,
  requests_count INTEGER NOT NULL DEFAULT 0,
  records_fetched INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS website_audits (
  id TEXT PRIMARY KEY,
  prospect_id TEXT NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  website_url TEXT NOT NULL,
  is_accessible INTEGER NOT NULL DEFAULT 0,
  http_status INTEGER,
  uses_https INTEGER NOT NULL DEFAULT 0,
  response_time_ms INTEGER,
  mobile_viewport INTEGER NOT NULL DEFAULT 0,
  title TEXT,
  meta_description TEXT,
  h1_count INTEGER NOT NULL DEFAULT 0,
  robots_allowed INTEGER NOT NULL DEFAULT 1,
  has_sitemap INTEGER NOT NULL DEFAULT 0,
  has_robots_txt INTEGER NOT NULL DEFAULT 0,
  has_structured_data INTEGER NOT NULL DEFAULT 0,
  has_contact_info INTEGER NOT NULL DEFAULT 0,
  has_cta INTEGER NOT NULL DEFAULT 0,
  detected_tech_json TEXT NOT NULL DEFAULT '[]',
  findings_json TEXT NOT NULL DEFAULT '[]',
  audit_timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS prospect_research (
  id TEXT PRIMARY KEY,
  prospect_id TEXT NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  job_id TEXT REFERENCES discovery_jobs(id) ON DELETE SET NULL,
  business_summary TEXT,
  customer_profile TEXT,
  identified_needs_json TEXT NOT NULL DEFAULT '[]',
  website_weaknesses_json TEXT NOT NULL DEFAULT '[]',
  seo_opportunities_json TEXT NOT NULL DEFAULT '[]',
  marketing_opportunities_json TEXT NOT NULL DEFAULT '[]',
  recommended_services_json TEXT NOT NULL DEFAULT '[]',
  suggested_approach TEXT,
  confidence_level TEXT NOT NULL DEFAULT 'Low',
  qualification_explanation TEXT,
  uncertain_flags_json TEXT NOT NULL DEFAULT '[]',
  ai_provider TEXT,
  ai_model TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS prospect_scores (
  id TEXT PRIMARY KEY,
  prospect_id TEXT NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  total_score INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL,
  service_relevance_score INTEGER NOT NULL DEFAULT 0,
  website_opportunity_score INTEGER NOT NULL DEFAULT 0,
  seo_opportunity_score INTEGER NOT NULL DEFAULT 0,
  business_suitability_score INTEGER NOT NULL DEFAULT 0,
  contactability_score INTEGER NOT NULL DEFAULT 0,
  location_suitability_score INTEGER NOT NULL DEFAULT 0,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  uncertain_review_required INTEGER NOT NULL DEFAULT 1,
  scored_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS prospect_duplicate_candidates (
  id TEXT PRIMARY KEY,
  incoming_name TEXT NOT NULL,
  incoming_domain TEXT,
  incoming_email TEXT,
  incoming_phone TEXT,
  source_key TEXT NOT NULL,
  source_record_id TEXT,
  existing_prospect_id TEXT REFERENCES prospects(id) ON DELETE CASCADE,
  existing_client_id TEXT REFERENCES clients(id) ON DELETE CASCADE,
  match_reason TEXT NOT NULL,
  payload_json TEXT NOT NULL DEFAULT '{}',
  resolution_status TEXT NOT NULL DEFAULT 'Pending',
  resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS outreach_drafts (
  id TEXT PRIMARY KEY,
  prospect_id TEXT NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email',
  draft_type TEXT NOT NULL DEFAULT 'business_intro',
  subject TEXT,
  body TEXT NOT NULL,
  personalized_points_json TEXT NOT NULL DEFAULT '[]',
  recommended_service TEXT,
  approval_status TEXT NOT NULL DEFAULT 'Pending Approval',
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_at TEXT,
  rejection_reason TEXT,
  recipient_address TEXT,
  sent_at TEXT,
  sent_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  provider_message_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

function normalizePgUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace('sslmode=require', 'sslmode=verify-full');
}

function getPostgresConnectionString(): string | undefined {
  if (process.env.GROWTHOS_SQLITE_PATH) return undefined;
  return normalizePgUrl(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

function getDirectPostgresConnectionString(): string | undefined {
  if (process.env.GROWTHOS_SQLITE_PATH) return undefined;
  return normalizePgUrl(
    process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL
  );
}

export function isPostgresMode(): boolean {
  return Boolean(getPostgresConnectionString());
}

/** Converts Postgres $1, $2 parameters to SQLite ? placeholders, expanding repeated indices if needed */
function convertPgSqlToSqlite(sql: string, params: SqlParam[]): { sql: string; params: SqlParam[] } {
  const expanded: SqlParam[] = [];
  const converted = sql.replace(/\$(\d+)/g, (_, idxStr) => {
    const idx = Number(idxStr) - 1;
    expanded.push(params[idx] ?? null);
    return '?';
  });
  return { sql: converted, params: expanded };
}

function normalizeSqliteParam(value: SqlParam): string | number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value;
}

type SqliteDb = {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): Record<string, unknown>[];
    get(...params: unknown[]): Record<string, unknown> | undefined;
    run(...params: unknown[]): { changes: number };
  };
};

const globalForDb = globalThis as unknown as {
  __growthosPool?: Pool;
  __growthosSqlite?: SqliteDb;
  __growthosSqlitePath?: string;
  __growthosInitPromise?: Promise<void>;
};

function getSqlitePath(): string {
  if (process.env.GROWTHOS_SQLITE_PATH) {
    return process.env.GROWTHOS_SQLITE_PATH;
  }
  return path.join(process.cwd(), '.data', 'growthos.db');
}

function getSqliteDb(): SqliteDb {
  const targetPath = getSqlitePath();
  if (globalForDb.__growthosSqlite && globalForDb.__growthosSqlitePath === targetPath) {
    return globalForDb.__growthosSqlite;
  }
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }
  const req = createRequire(import.meta.url);
  const { DatabaseSync } = req('node:sqlite') as { DatabaseSync: new (p: string) => SqliteDb };
  const sqlite = new DatabaseSync(targetPath);
  sqlite.exec(SQLITE_SCHEMA_SQL);
  globalForDb.__growthosSqlite = sqlite;
  globalForDb.__growthosSqlitePath = targetPath;
  return sqlite;
}

export function getPgPool(): Pool {
  if (!globalForDb.__growthosPool) {
    const connectionString = getPostgresConnectionString();
    const pool = new Pool({
      connectionString,
      max: 10,
      ssl:
        connectionString && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1')
          ? { rejectUnauthorized: false }
          : undefined,
    });
    pool.on('error', (err) => {
      console.error('[Lakebase Postgres Pool] Idle client error:', err.message);
    });
    try {
      attachDatabasePool(pool);
    } catch {
      // Safe no-op outside Vercel Fluid compute
    }
    globalForDb.__growthosPool = pool;
  }
  return globalForDb.__growthosPool;
}

class PgExecutor implements DbExecutor {
  constructor(private client: Pool | PoolClient) {}

  async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    const res = await this.client.query(sql, params);
    return res.rows as T[];
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params: SqlParam[] = []): Promise<{ changes: number }> {
    const res = await this.client.query(sql, params);
    return { changes: res.rowCount ?? 0 };
  }
}

class SqliteExecutor implements DbExecutor {
  constructor(private db: SqliteDb) {}

  async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    const { sql: q, params: p } = convertPgSqlToSqlite(sql, params);
    const stmt = this.db.prepare(q);
    return stmt.all(...p.map(normalizeSqliteParam)) as T[];
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T | null> {
    const { sql: q, params: p } = convertPgSqlToSqlite(sql, params);
    const stmt = this.db.prepare(q);
    const row = stmt.get(...p.map(normalizeSqliteParam));
    return (row as T | undefined) ?? null;
  }

  async execute(sql: string, params: SqlParam[] = []): Promise<{ changes: number }> {
    const { sql: q, params: p } = convertPgSqlToSqlite(sql, params);
    const stmt = this.db.prepare(q);
    const info = stmt.run(...p.map(normalizeSqliteParam));
    return { changes: info.changes };
  }
}

async function seedDefaults(exec: DbExecutor): Promise<void> {
  const rolesData = [
    {
      key: 'SUPER_ADMIN',
      name: 'Super Admin',
      description: 'Full access across leads, clients, analytics, users, integrations, and system settings.',
    },
    {
      key: 'ADMIN',
      name: 'Admin',
      description: 'Manages leads, prospects, clients, follow-ups, proposals, projects, and reports.',
    },
    {
      key: 'SALES_EXECUTIVE',
      name: 'Sales Executive',
      description: 'Manages assigned leads, prospects, opportunities, follow-ups, and notes.',
    },
  ] as const;

  for (const r of rolesData) {
    const perms = JSON.stringify(ROLE_PERMISSIONS[r.key]);
    await exec.execute(
      `INSERT INTO roles (id, key, name, description, permissions_json, is_system)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (key) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, permissions_json = EXCLUDED.permissions_json`,
      [newId(), r.key, r.name, r.description, perms, true]
    );
  }

  for (const src of LEAD_SOURCES_SEED) {
    await exec.execute(
      `INSERT INTO lead_sources (id, key, name, category, is_active)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (key) DO NOTHING`,
      [newId(), src.key, src.name, src.category, true]
    );
  }

  const defaultRules = [
    {
      key: 'new_website_enquiry',
      name: 'New Website Enquiry',
      trigger_event: 'enquiry.submitted',
      description: 'Creates CRM lead, records source/UTM attribution, notifies admins, sends acknowledgement email, and schedules initial follow-up.',
      config_json: JSON.stringify({ defaultFollowUpHours: 4, sendAcknowledgement: true, notifyAdmins: true }),
    },
    {
      key: 'new_manual_lead',
      name: 'New Manual Lead',
      trigger_event: 'lead.created_manual',
      description: 'Assigns owner, records creation activity, and schedules initial follow-up.',
      config_json: JSON.stringify({ defaultFollowUpHours: 24 }),
    },
    {
      key: 'lead_followup_reminder',
      name: 'Lead Follow-up Reminders',
      trigger_event: 'followup.due',
      description: 'Identifies upcoming and overdue follow-ups and creates in-app notifications.',
      config_json: JSON.stringify({ lookaheadHours: 24 }),
    },
    {
      key: 'proposal_sent_followup',
      name: 'Proposal Sent Follow-up',
      trigger_event: 'proposal.sent',
      description: 'Updates proposal status, logs sending event, schedules a 3-day follow-up, and notifies assigned owner.',
      config_json: JSON.stringify({ followUpDays: 3 }),
    },
    {
      key: 'deal_won_conversion',
      name: 'Deal Won Client Conversion',
      trigger_event: 'deal.won',
      description: 'Converts associated lead into a client without duplicates and logs won revenue.',
      config_json: JSON.stringify({ autoCreateClient: true }),
    },
    {
      key: 'deal_lost_archive',
      name: 'Deal Lost Preservation',
      trigger_event: 'deal.lost',
      description: 'Records loss reason, preserves full activity history, and enables future reactivation.',
      config_json: JSON.stringify({ requireLossReason: true }),
    },
    {
      key: 'lead_hunter_daily',
      name: 'Daily Automated Lead Discovery',
      trigger_event: 'cron.daily_0800_ist',
      description: 'Runs authorised business discovery, respectful website audits, Gemini AI qualification, scoring, outreach drafts, and daily report.',
      config_json: JSON.stringify({ scheduleCron: '30 2 * * *', timezone: 'Asia/Kolkata', dailyLimit: 25 }),
    },
  ];

  for (const rule of defaultRules) {
    await exec.execute(
      `INSERT INTO automation_rules (id, key, name, trigger_event, description, is_active, config_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (key) DO NOTHING`,
      [newId(), rule.key, rule.name, rule.trigger_event, rule.description, true, rule.config_json]
    );
  }

  const defaultIntegrations = [
    { key: 'neon_postgres', name: 'Neon Lakebase Postgres', category: 'database' },
    { key: 'neon_auth', name: 'Neon Auth (Managed Better Auth)', category: 'auth' },
    { key: 'neon_object_storage', name: 'Neon Object Storage (S3)', category: 'storage' },
    { key: 'neon_ai_gateway', name: 'Neon AI Gateway', category: 'ai' },
    { key: 'neon_realtime', name: 'Neon Realtime Live SQL', category: 'realtime' },
    { key: 'resend', name: 'Resend Email', category: 'email' },
    { key: 'smtp', name: 'SMTP Mailer', category: 'email' },
    { key: 'whatsapp_cloud', name: 'WhatsApp Business Platform', category: 'messaging' },
    { key: 'google_calendar', name: 'Google Calendar & Meet', category: 'calendar' },
    { key: 'ga4', name: 'Google Analytics 4', category: 'analytics' },
    { key: 'gsc', name: 'Google Search Console', category: 'seo' },
    { key: 'meta_pixel', name: 'Meta Pixel', category: 'ads' },
    { key: 'google_ads', name: 'Google Ads Conversion Tracking', category: 'ads' },
    { key: 'n8n_webhook', name: 'n8n Webhooks', category: 'automation' },
  ];

  for (const integ of defaultIntegrations) {
    await exec.execute(
      `INSERT INTO integrations (id, key, name, category, is_enabled, status, config_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (key) DO NOTHING`,
      [newId(), integ.key, integ.name, integ.category, false, 'not_configured', '{}']
    );
  }

  const defaultSettings: Record<string, unknown> = {
    company: {
      name: 'IgniteX Solutions',
      brandTitle: 'IgniteX GrowthOS',
      website: 'https://www.ignitexsolution.com',
      email: 'contact@ignitexsolution.com',
      phone: '+91 8935860306',
      address: 'Bistupur, Jamshedpur - 831005, Jharkhand, India',
      secondaryAddress: 'Aims Green Avenue, C-1705, Noida - 201318, UP, India',
      gstin: '',
    },
    billing: {
      currency: 'INR',
      taxEnabled: true,
      defaultTaxRate: 18,
      taxLabel: 'GST',
      defaultProposalValidityDays: 14,
      defaultTerms:
        '1. 50% advance payment to initiate project kickoff.\n2. Remaining balance due per agreed milestones.\n3. Scope changes beyond documented deliverables will be quoted separately.',
    },
    workflow: {
      leadAssignmentMode: 'manual',
      defaultFollowUpIntervalHours: 24,
      notifyEmailOnNewEnquiry: true,
      sendAcknowledgementEmail: true,
    },
  };

  for (const [k, v] of Object.entries(defaultSettings)) {
    await exec.execute(
      `INSERT INTO system_settings (key, value_json)
       VALUES ($1, $2)
       ON CONFLICT (key) DO NOTHING`,
      [k, JSON.stringify(v)]
    );
  }

  await exec.execute(
    `INSERT INTO lead_hunter_configs (
      id, name, is_automation_enabled, schedule_cron, schedule_label,
      target_countries_json, target_states_json, target_cities_json,
      target_industries_json, target_services_json, website_required,
      min_opportunity_score, daily_discovery_limit, exclude_existing_prospects,
      exclude_existing_clients, exclude_dnc, ai_provider, research_enabled,
      require_human_approval, scoring_weights_json, notify_email
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
    ON CONFLICT (id) DO NOTHING`,
    [
      'default',
      'Jharkhand & India Growth Target',
      false,
      '30 2 * * *',
      '08:00 AM IST',
      JSON.stringify(['India']),
      JSON.stringify(['Jharkhand']),
      JSON.stringify([...LEAD_HUNTER_DEFAULT_CITIES]),
      JSON.stringify([...LEAD_HUNTER_DEFAULT_INDUSTRIES]),
      JSON.stringify([...LEAD_HUNTER_SERVICES]),
      false,
      60,
      25,
      true,
      true,
      true,
      'gemini',
      true,
      true,
      JSON.stringify(DEFAULT_SCORING_WEIGHTS),
      process.env.ADMIN_EMAIL || null,
    ]
  );

  const discoverySources = [
    {
      key: 'manual_entry',
      name: 'Manual Business Discovery',
      provider_type: 'manual',
      description: 'Verified businesses submitted manually from the Lead Hunter console.',
      is_enabled: true,
      requires_subscription: false,
      rate_limit_per_day: 500,
      env_vars: [],
    },
    {
      key: 'csv_import',
      name: 'Authorised CSV Directory Import',
      provider_type: 'csv',
      description: 'Permitted business directories or chamber/trade lists uploaded via CSV.',
      is_enabled: true,
      requires_subscription: false,
      rate_limit_per_day: 500,
      env_vars: [],
    },
    {
      key: 'json_directory_feed',
      name: 'Authorised Directory JSON Feed',
      provider_type: 'json_feed',
      description: 'Connects to a licensed partner API or internal JSON feed via server-side bearer auth.',
      is_enabled: false,
      requires_subscription: false,
      rate_limit_per_day: 100,
      env_vars: ['LEAD_HUNTER_DIRECTORY_API_URL', 'LEAD_HUNTER_DIRECTORY_API_KEY'],
    },
    {
      key: 'google_places_official',
      name: 'Google Places API (New) — Official',
      provider_type: 'official_api',
      description: 'Official Google Places Text Search API (strict field masks & API terms; Google Cloud billing required).',
      is_enabled: false,
      requires_subscription: true,
      rate_limit_per_day: 30,
      env_vars: ['GOOGLE_PLACES_API_KEY'],
    },
    {
      key: 'foursquare_places',
      name: 'Foursquare Places API — Licensed Directory',
      provider_type: 'official_api',
      description: 'Official Foursquare Places v3 business search API (requires API key & plan quota).',
      is_enabled: false,
      requires_subscription: true,
      rate_limit_per_day: 50,
      env_vars: ['FOURSQUARE_API_KEY'],
    },
  ];

  for (const ds of discoverySources) {
    await exec.execute(
      `INSERT INTO discovery_sources (id, key, name, provider_type, description, is_enabled, requires_subscription, rate_limit_per_day, env_vars_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (key) DO NOTHING`,
      [
        newId(),
        ds.key,
        ds.name,
        ds.provider_type,
        ds.description,
        ds.is_enabled,
        ds.requires_subscription,
        ds.rate_limit_per_day,
        JSON.stringify(ds.env_vars),
      ]
    );
  }

  const seedEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const seedPass = process.env.ADMIN_SEED_PASSWORD;
  if (seedEmail && seedPass && seedPass.length >= 8) {
    const existingCount = await exec.queryOne<{ cnt: number | string }>('SELECT COUNT(*) AS cnt FROM users');
    if (Number(existingCount?.cnt ?? 0) === 0) {
      const salt = crypto.randomBytes(16).toString('hex');
      const derived = crypto.scryptSync(seedPass, salt, 64).toString('hex');
      const hash = `${salt}:${derived}`;
      await exec.execute(
        `INSERT INTO users (id, name, email, password_hash, role_key, title, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [newId(), process.env.ADMIN_SEED_NAME || 'IgniteX Super Admin', seedEmail, hash, 'SUPER_ADMIN', 'Managing Director', true]
      );
    }
  }
}

export async function ensureDbReady(): Promise<void> {
  if (globalForDb.__growthosInitPromise) {
    return globalForDb.__growthosInitPromise;
  }

  globalForDb.__growthosInitPromise = (async () => {
    if (isPostgresMode()) {
      // Use direct unpooled URL for schema migrations per Neon Postgres best practices
      const directUrl = getDirectPostgresConnectionString();
      const migrationPool = new Pool({
        connectionString: directUrl,
        max: 2,
        ssl:
          directUrl && !directUrl.includes('localhost') && !directUrl.includes('127.0.0.1')
            ? { rejectUnauthorized: false }
            : undefined,
      });
      try {
        for (const file of ['001_init.sql', '003_lead_hunter.sql']) {
          const migrationPath = path.join(process.cwd(), 'db', 'migrations', file);
          if (fs.existsSync(migrationPath)) {
            const ddl = fs.readFileSync(migrationPath, 'utf8');
            await migrationPool.query(ddl);
          }
        }
        await seedDefaults(new PgExecutor(migrationPool));
      } finally {
        await migrationPool.end();
      }
    } else {
      const sqlite = getSqliteDb();
      await seedDefaults(new SqliteExecutor(sqlite));
    }
  })();

  try {
    await globalForDb.__growthosInitPromise;
  } catch (err) {
    globalForDb.__growthosInitPromise = undefined;
    throw err;
  }
}

export async function getExecutor(): Promise<DbExecutor> {
  await ensureDbReady();
  if (isPostgresMode()) {
    return new PgExecutor(getPgPool());
  }
  return new SqliteExecutor(getSqliteDb());
}

export async function dbQuery<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
  const exec = await getExecutor();
  return exec.query<T>(sql, params);
}

export async function dbQueryOne<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T | null> {
  const exec = await getExecutor();
  return exec.queryOne<T>(sql, params);
}

export async function dbExecute(sql: string, params: SqlParam[] = []): Promise<{ changes: number }> {
  const exec = await getExecutor();
  return exec.execute(sql, params);
}

export async function dbTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
  await ensureDbReady();
  if (isPostgresMode()) {
    const client = await getPgPool().connect();
    try {
      await client.query('BEGIN');
      const result = await fn(new PgExecutor(client));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } else {
    const sqlite = getSqliteDb();
    sqlite.exec('BEGIN IMMEDIATE');
    try {
      const result = await fn(new SqliteExecutor(sqlite));
      sqlite.exec('COMMIT');
      return result;
    } catch (err) {
      sqlite.exec('ROLLBACK');
      throw err;
    }
  }
}

export function resetDbForTests(): void {
  globalForDb.__growthosInitPromise = undefined;
  globalForDb.__growthosSqlite = undefined;
  globalForDb.__growthosSqlitePath = undefined;
}
