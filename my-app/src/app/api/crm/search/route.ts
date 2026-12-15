import { NextRequest, NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim().toLowerCase() || '';
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const like = `%${q}%`;
  const results: Array<{ type: string; id: string; code?: string; title: string; subtitle?: string; href: string }> = [];

  const leadScope = hasPermission(user, 'leads:read_all') ? '' : ' AND assigned_to = $2';
  const leadParams = hasPermission(user, 'leads:read_all') ? [like] : [like, user.id];

  const leads = await dbQuery<{ id: string; lead_code: string; full_name: string; company_name: string | null; status: string }>(
    `SELECT id, lead_code, full_name, company_name, status FROM leads
     WHERE deleted_at IS NULL${leadScope}
       AND (LOWER(full_name) LIKE $1 OR LOWER(COALESCE(company_name,'')) LIKE $1 OR LOWER(COALESCE(email,'')) LIKE $1 OR LOWER(COALESCE(phone,'')) LIKE $1 OR LOWER(lead_code) LIKE $1)
     LIMIT 5`,
    leadParams
  );
  for (const r of leads) {
    results.push({
      type: 'Leads',
      id: r.id,
      code: r.lead_code,
      title: r.full_name,
      subtitle: `${r.company_name || 'Individual'} • ${r.status}`,
      href: `/dashboard/leads/${r.id}`,
    });
  }

  const prospects = await dbQuery<{ id: string; prospect_code: string; business_name: string; city: string | null; status: string }>(
    `SELECT id, prospect_code, business_name, city, status FROM prospects
     WHERE deleted_at IS NULL
       AND (LOWER(business_name) LIKE $1 OR LOWER(COALESCE(contact_person,'')) LIKE $1 OR LOWER(COALESCE(email,'')) LIKE $1 OR LOWER(COALESCE(phone,'')) LIKE $1 OR LOWER(prospect_code) LIKE $1)
     LIMIT 5`,
    [like]
  );
  for (const r of prospects) {
    results.push({
      type: 'Prospects',
      id: r.id,
      code: r.prospect_code,
      title: r.business_name,
      subtitle: `${r.city || '—'} • ${r.status}`,
      href: `/dashboard/prospects`,
    });
  }

  const clients = await dbQuery<{ id: string; client_code: string; company_name: string; contact_name: string }>(
    `SELECT id, client_code, company_name, contact_name FROM clients
     WHERE deleted_at IS NULL
       AND (LOWER(company_name) LIKE $1 OR LOWER(contact_name) LIKE $1 OR LOWER(COALESCE(email,'')) LIKE $1 OR LOWER(COALESCE(phone,'')) LIKE $1 OR LOWER(client_code) LIKE $1)
     LIMIT 5`,
    [like]
  );
  for (const r of clients) {
    results.push({
      type: 'Clients',
      id: r.id,
      code: r.client_code,
      title: r.company_name,
      subtitle: r.contact_name,
      href: `/dashboard/clients/${r.id}`,
    });
  }

  const deals = await dbQuery<{ id: string; deal_code: string; title: string; stage: string }>(
    `SELECT id, deal_code, title, stage FROM deals
     WHERE deleted_at IS NULL AND (LOWER(title) LIKE $1 OR LOWER(deal_code) LIKE $1)
     LIMIT 5`,
    [like]
  );
  for (const r of deals) {
    results.push({
      type: 'Deals',
      id: r.id,
      code: r.deal_code,
      title: r.title,
      subtitle: r.stage,
      href: `/dashboard/deals`,
    });
  }

  const proposals = await dbQuery<{ id: string; proposal_code: string; project_title: string; client_name: string }>(
    `SELECT id, proposal_code, project_title, client_name FROM proposals
     WHERE deleted_at IS NULL AND (LOWER(project_title) LIKE $1 OR LOWER(client_name) LIKE $1 OR LOWER(proposal_code) LIKE $1)
     LIMIT 5`,
    [like]
  );
  for (const r of proposals) {
    results.push({
      type: 'Proposals',
      id: r.id,
      code: r.proposal_code,
      title: r.project_title,
      subtitle: r.client_name,
      href: `/dashboard/proposals`,
    });
  }

  const projects = await dbQuery<{ id: string; project_code: string; name: string; status: string }>(
    `SELECT id, project_code, name, status FROM projects
     WHERE deleted_at IS NULL AND (LOWER(name) LIKE $1 OR LOWER(project_code) LIKE $1)
     LIMIT 5`,
    [like]
  );
  for (const r of projects) {
    results.push({
      type: 'Projects',
      id: r.id,
      code: r.project_code,
      title: r.name,
      subtitle: r.status,
      href: `/dashboard/projects`,
    });
  }

  const tasks = await dbQuery<{ id: string; title: string; status: string }>(
    `SELECT id, title, status FROM tasks WHERE LOWER(title) LIKE $1 LIMIT 5`,
    [like]
  );
  for (const r of tasks) {
    results.push({
      type: 'Tasks',
      id: r.id,
      title: r.title,
      subtitle: r.status,
      href: `/dashboard/tasks`,
    });
  }

  return NextResponse.json({ results });
}
