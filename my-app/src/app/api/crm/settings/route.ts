import { NextRequest, NextResponse } from 'next/server';
import { dbExecute, dbQuery, dbQueryOne, nowIso } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';

export async function GET() {
  const auth = await requireApiAuth('settings:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const [settingsRows, automationRules, auditLogs, emailLogs] = await Promise.all([
    dbQuery<{ key: string; value_json: string | Record<string, unknown> }>(`SELECT key, value_json FROM system_settings`),
    dbQuery(`SELECT * FROM automation_rules ORDER BY name ASC`),
    dbQuery(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50`),
    dbQuery(`SELECT * FROM email_logs ORDER BY created_at DESC LIMIT 30`),
  ]);

  const settings: Record<string, unknown> = {};
  for (const r of settingsRows) {
    settings[r.key] = typeof r.value_json === 'string' ? JSON.parse(r.value_json || '{}') : r.value_json;
  }

  return NextResponse.json({ settings, automationRules, auditLogs, emailLogs });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('settings:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const now = nowIso();

  if (body.kind === 'automation_rule') {
    await dbExecute(
      `UPDATE automation_rules SET is_active = $1, updated_at = $2 WHERE key = $3`,
      [Boolean(body.is_active), now, body.key]
    );
    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'automation_rule.toggled',
      entityType: 'automation_rule',
      entityId: body.key,
      details: { is_active: Boolean(body.is_active) },
    });
    return NextResponse.json({ success: true });
  }

  const key = String(body.key || '');
  if (!key || !body.value) {
    return NextResponse.json({ error: 'Setting key and value required' }, { status: 400 });
  }

  await dbExecute(
    `INSERT INTO system_settings (key, value_json, updated_by, updated_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at`,
    [key, JSON.stringify(body.value), user.id, now]
  );

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: 'system_settings.updated',
    entityType: 'system_settings',
    entityId: key,
  });

  return NextResponse.json({ success: true });
}

/** DPDP Data Principal Export & Erasure workflow */
export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('settings:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const email = String(body.email || '').trim().toLowerCase();
  const action = body.action === 'erase' ? 'erase' : 'export';

  if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

  if (action === 'export') {
    const leads = await dbQuery(`SELECT * FROM leads WHERE LOWER(email) = $1`, [email]);
    const prospects = await dbQuery(`SELECT * FROM prospects WHERE LOWER(email) = $1`, [email]);
    const clients = await dbQuery(`SELECT * FROM clients WHERE LOWER(email) = $1`, [email]);

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'dpdp.data_exported',
      entityType: 'privacy_request',
      details: { targetEmail: email, counts: { leads: leads.length, prospects: prospects.length, clients: clients.length } },
    });

    return NextResponse.json({ email, leads, prospects, clients });
  }

  // DPDP Erasure / Anonymisation
  const now = nowIso();
  const existingLead = await dbQueryOne<{ id: string }>(`SELECT id FROM leads WHERE LOWER(email) = $1`, [email]);
  await dbExecute(
    `UPDATE leads SET full_name = 'Erased Data Principal', email = NULL, phone = NULL, alternate_phone = NULL, notes = NULL, deleted_at = $1, updated_at = $1
     WHERE LOWER(email) = $2`,
    [now, email]
  );
  await dbExecute(
    `UPDATE prospects SET contact_person = 'Erased', email = NULL, phone = NULL, do_not_contact = true, status = 'Do Not Contact', updated_at = $1
     WHERE LOWER(email) = $2`,
    [now, email]
  );

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: 'dpdp.data_erased',
    entityType: 'privacy_request',
    entityId: existingLead?.id || email,
    details: { targetEmail: email },
  });

  return NextResponse.json({ success: true, message: `Personal records for ${email} anonymised and marked deleted.` });
}
