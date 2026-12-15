import { NextRequest, NextResponse } from 'next/server';
import { dbQuery, dbQueryOne, type SqlParam } from '@/lib/db';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim().toLowerCase() || '';
  const category = searchParams.get('category') || '';
  const city = searchParams.get('city')?.trim().toLowerCase() || '';
  const industry = searchParams.get('industry')?.trim().toLowerCase() || '';
  const hasAudit = searchParams.get('hasAudit') === 'true';
  const qualifiedOnly = searchParams.get('qualifiedOnly') === 'true';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10)));

  const where: string[] = ['p.deleted_at IS NULL'];
  const params: SqlParam[] = [];
  let idx = 1;

  if (!hasPermission(user, 'prospects:read_all')) {
    where.push(`p.assigned_to = $${idx++}`);
    params.push(user.id);
  }
  if (q) {
    where.push(
      `(LOWER(p.business_name) LIKE $${idx} OR LOWER(COALESCE(p.city,'')) LIKE $${idx} OR LOWER(COALESCE(p.industry,'')) LIKE $${idx} OR LOWER(COALESCE(p.normalized_domain,'')) LIKE $${idx})`
    );
    params.push(`%${q}%`);
    idx++;
  }
  if (category) {
    where.push(`p.ai_qualification = $${idx++}`);
    params.push(category);
  }
  if (city) {
    where.push(`LOWER(COALESCE(p.city,'')) LIKE $${idx++}`);
    params.push(`%${city}%`);
  }
  if (industry) {
    where.push(`LOWER(COALESCE(p.industry,'')) LIKE $${idx++}`);
    params.push(`%${industry}%`);
  }
  if (hasAudit) {
    where.push(`p.website_audit_json IS NOT NULL`);
  }
  if (qualifiedOnly) {
    where.push(`COALESCE(p.ai_score, 0) >= 60`);
  }

  const whereSql = where.join(' AND ');
  const countRow = await dbQueryOne<{ cnt: number | string }>(`SELECT COUNT(*) AS cnt FROM prospects p WHERE ${whereSql}`, params);
  const total = Number(countRow?.cnt ?? 0);

  const items = await dbQuery(
    `SELECT p.*,
      (SELECT r.business_summary FROM prospect_research r WHERE r.prospect_id = p.id ORDER BY r.created_at DESC LIMIT 1) AS ai_summary,
      (SELECT r.recommended_services_json FROM prospect_research r WHERE r.prospect_id = p.id ORDER BY r.created_at DESC LIMIT 1) AS recommended_services_json,
      (SELECT r.uncertain_flags_json FROM prospect_research r WHERE r.prospect_id = p.id ORDER BY r.created_at DESC LIMIT 1) AS uncertain_flags_json,
      (SELECT r.suggested_approach FROM prospect_research r WHERE r.prospect_id = p.id ORDER BY r.created_at DESC LIMIT 1) AS suggested_approach,
      (SELECT s.evidence_json FROM prospect_scores s WHERE s.prospect_id = p.id ORDER BY s.scored_at DESC LIMIT 1) AS score_evidence_json,
      (SELECT s.uncertain_review_required FROM prospect_scores s WHERE s.prospect_id = p.id ORDER BY s.scored_at DESC LIMIT 1) AS uncertain_review_required
     FROM prospects p
     WHERE ${whereSql}
     ORDER BY COALESCE(p.ai_score, -1) DESC, p.created_at DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    [...params, pageSize, (page - 1) * pageSize]
  );

  return NextResponse.json({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
