import { NextRequest, NextResponse } from 'next/server';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso } from '@/lib/db';
import { hasPermission, recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode, normalizeEmail, normalizePhone, parseCsv } from '@/lib/crm/codes';
import { sanitizeCsvCell } from '@/lib/security/rate-limit';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') || 'jobs';
  const entity = searchParams.get('entity') || 'leads';

  if (action === 'export') {
    const auth = await requireApiAuth('leads:export');
    if (auth.errorResponse) return auth.errorResponse;
    const user = auth.user;

    if (entity === 'prospects') {
      const scope = hasPermission(user, 'prospects:read_all') ? '' : ' AND assigned_to = $1';
      const params = hasPermission(user, 'prospects:read_all') ? [] : [user.id];
      const rows = await dbQuery<Record<string, unknown>>(
        `SELECT prospect_code, business_name, industry, contact_person, email, phone, website, city, status, estimated_value, do_not_contact, created_at
         FROM prospects WHERE deleted_at IS NULL${scope} ORDER BY created_at DESC`,
        params
      );
      const headers = ['prospect_code', 'business_name', 'industry', 'contact_person', 'email', 'phone', 'website', 'city', 'status', 'estimated_value', 'do_not_contact', 'created_at'];
      const csv = [
        headers.join(','),
        ...rows.map((r) => headers.map((h) => sanitizeCsvCell(r[h])).join(',')),
      ].join('\n');

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="ignitex-prospects.csv"',
        },
      });
    }

    const scope = hasPermission(user, 'leads:read_all') ? '' : ' AND assigned_to = $1';
    const params = hasPermission(user, 'leads:read_all') ? [] : [user.id];
    const rows = await dbQuery<Record<string, unknown>>(
      `SELECT lead_code, full_name, company_name, email, phone, interested_service, estimated_budget, source_key, priority, status, city, created_at
       FROM leads WHERE deleted_at IS NULL${scope} ORDER BY created_at DESC`,
      params
    );
    const headers = ['lead_code', 'full_name', 'company_name', 'email', 'phone', 'interested_service', 'estimated_budget', 'source_key', 'priority', 'status', 'city', 'created_at'];
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => sanitizeCsvCell(r[h])).join(',')),
    ].join('\n');

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="ignitex-leads.csv"',
      },
    });
  }

  const auth = await requireApiAuth('leads:import');
  if (auth.errorResponse) return auth.errorResponse;
  const jobs = await dbQuery(`SELECT * FROM import_jobs ORDER BY created_at DESC LIMIT 20`);
  return NextResponse.json({ jobs });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('leads:import');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    const body = await req.json();
    const entityType = body.entityType === 'prospects' ? 'prospects' : 'leads';
    const fileName = String(body.fileName || 'import.csv');
    const csvText = String(body.csvText || '');
    const mapping = (body.mapping || {}) as Record<string, string>;

    const { rows } = parseCsv(csvText);
    if (rows.length === 0) {
      return NextResponse.json({ error: 'CSV contains no data rows.' }, { status: 400 });
    }
    if (rows.length > 2000) {
      return NextResponse.json({ error: 'Maximum 2000 rows per import batch.' }, { status: 400 });
    }

    let imported = 0;
    let skipped = 0;
    const errors: Array<{ row: number; reason: string }> = [];
    const now = nowIso();

    const getVal = (row: Record<string, string>, field: string, fallbacks: string[]) => {
      const mappedCol = mapping[field];
      if (mappedCol && row[mappedCol] !== undefined) return row[mappedCol].trim();
      for (const f of fallbacks) {
        if (row[f] !== undefined) return row[f].trim();
      }
      return '';
    };

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rowNum = i + 2;

      if (entityType === 'prospects') {
        const businessName = getVal(r, 'business_name', ['business_name', 'Business Name', 'company', 'Company']);
        if (!businessName) {
          errors.push({ row: rowNum, reason: 'Missing business_name' });
          continue;
        }
        const email = normalizeEmail(getVal(r, 'email', ['email', 'Email', 'business_email']));
        const phone = normalizePhone(getVal(r, 'phone', ['phone', 'Phone', 'phone_number']));
        const dup = await dbQueryOne(
          `SELECT id FROM prospects WHERE deleted_at IS NULL AND (LOWER(business_name) = LOWER($1) OR (CAST($2 AS TEXT) IS NOT NULL AND LOWER(email) = LOWER(CAST($2 AS TEXT))))`,
          [businessName, email]
        );
        if (dup) {
          skipped++;
          continue;
        }

        await dbExecute(
          `INSERT INTO prospects (id, prospect_code, business_name, industry, contact_person, email, phone, website, city, status, source, assigned_to, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
          [
            newId(),
            generateRecordCode('PR'),
            businessName,
            getVal(r, 'industry', ['industry', 'Industry']) || null,
            getVal(r, 'contact_person', ['contact_person', 'Contact Person', 'name']) || null,
            email,
            phone,
            getVal(r, 'website', ['website', 'Website']) || null,
            getVal(r, 'city', ['city', 'City', 'location']) || null,
            'Not Contacted',
            'CSV Import',
            user.id,
            now,
            now,
          ]
        );
        imported++;
      } else {
        const fullName = getVal(r, 'full_name', ['full_name', 'Full Name', 'name', 'Name']);
        if (!fullName) {
          errors.push({ row: rowNum, reason: 'Missing full_name' });
          continue;
        }
        const email = normalizeEmail(getVal(r, 'email', ['email', 'Email']));
        const phone = normalizePhone(getVal(r, 'phone', ['phone', 'Phone']));
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          errors.push({ row: rowNum, reason: `Invalid email: ${email}` });
          continue;
        }

        if (email || phone) {
          const dup = await dbQueryOne(
            `SELECT id FROM leads WHERE deleted_at IS NULL AND ((CAST($1 AS TEXT) IS NOT NULL AND LOWER(email) = LOWER(CAST($1 AS TEXT))) OR (CAST($2 AS TEXT) IS NOT NULL AND phone = CAST($2 AS TEXT)))`,
            [email, phone]
          );
          if (dup) {
            skipped++;
            continue;
          }
        }

        await dbExecute(
          `INSERT INTO leads (
            id, lead_code, full_name, company_name, email, phone, interested_service,
            estimated_budget, source_key, enquiry_type, priority, status, city, assigned_to, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
          [
            newId(),
            generateRecordCode('LD'),
            fullName,
            getVal(r, 'company_name', ['company_name', 'company', 'Company']) || null,
            email,
            phone,
            getVal(r, 'interested_service', ['interested_service', 'service', 'Service']) || null,
            getVal(r, 'estimated_budget', ['estimated_budget', 'budget', 'Budget']) || null,
            'manual_entry',
            'import',
            'Medium',
            'New',
            getVal(r, 'city', ['city', 'City', 'location']) || null,
            user.id,
            now,
            now,
          ]
        );
        imported++;
      }
    }

    const jobId = newId();
    await dbExecute(
      `INSERT INTO import_jobs (id, entity_type, file_name, total_rows, imported_rows, skipped_rows, error_rows, errors_json, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [jobId, entityType, fileName, rows.length, imported, skipped, errors.length, JSON.stringify(errors.slice(0, 100)), user.id]
    );

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'csv.imported',
      entityType,
      entityId: jobId,
      details: { total: rows.length, imported, skipped, errorCount: errors.length },
    });

    return NextResponse.json({
      jobId,
      totalRows: rows.length,
      importedRows: imported,
      skippedRows: skipped,
      errorRows: errors.length,
      errors: errors.slice(0, 50),
    });
  } catch (err) {
    console.error('[CRM Import] Error:', err);
    return NextResponse.json({ error: 'Failed to process CSV import' }, { status: 500 });
  }
}
