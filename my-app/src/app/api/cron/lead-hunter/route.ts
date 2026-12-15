import { NextRequest, NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';
import { getProviderConnectionStatus } from '@/lib/lead-hunter/providers';
import { getLeadHunterConfig, runLeadDiscoveryPipeline, sendDailyLeadHunterReport } from '@/lib/lead-hunter/runner';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get('authorization');

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized cron trigger' }, { status: 401 });
  }
  if (!cronSecret && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'CRON_SECRET must be configured in production' }, { status: 500 });
  }

  const cfg = await getLeadHunterConfig();
  if (!cfg || !Boolean(cfg.is_automation_enabled)) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: 'Lead Hunter scheduled automation is currently disabled in settings.',
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const sources = await dbQuery<{ key: string; endpoint_url: string | null }>(
    `SELECT key, endpoint_url FROM discovery_sources
     WHERE is_enabled = true AND provider_type IN ('json_feed', 'official_api')`
  );

  const runs = [];
  for (const src of sources) {
    const conn = getProviderConnectionStatus(src.key, src.endpoint_url);
    if (!conn.configured) continue;

    const summary = await runLeadDiscoveryPipeline({
      sourceKey: src.key,
      triggerType: 'cron',
      idempotencyKey: `cron-${src.key}-${today}`,
      skipEmailReport: true,
    });
    runs.push({ sourceKey: src.key, ...summary });
  }

  const report = await sendDailyLeadHunterReport({
    recipient: cfg.notify_email || process.env.ADMIN_EMAIL || undefined,
  });

  return NextResponse.json({
    ok: true,
    date: today,
    runsExecuted: runs.length,
    runs,
    emailReport: report,
  });
}
