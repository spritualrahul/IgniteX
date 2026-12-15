import { NextRequest, NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get('jobId');

  if (jobId) {
    const logs = await dbQuery(
      `SELECT * FROM discovery_job_logs WHERE job_id = $1 ORDER BY created_at ASC`,
      [jobId]
    );
    return NextResponse.json({ logs });
  }

  const jobs = await dbQuery(
    `SELECT j.*, s.name AS source_name, c.name AS campaign_name, u.name AS actor_name
     FROM discovery_jobs j
     LEFT JOIN discovery_sources s ON s.key = j.source_key
     LEFT JOIN lead_hunter_campaigns c ON c.id = j.campaign_id
     LEFT JOIN users u ON u.id = j.created_by
     ORDER BY j.created_at DESC
     LIMIT 50`
  );

  const usageLogs = await dbQuery(
    `SELECT * FROM discovery_usage_logs ORDER BY created_at DESC LIMIT 30`
  );

  return NextResponse.json({ jobs, usageLogs });
}
