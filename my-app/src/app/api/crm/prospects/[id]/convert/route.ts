import { NextRequest, NextResponse } from 'next/server';
import { dbTransaction, newId, nowIso } from '@/lib/db';
import { hasPermission, recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode } from '@/lib/crm/codes';
import { logActivity } from '@/lib/crm/activity';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth('prospects:convert');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;
  const { id } = await params;

  try {
    const result = await dbTransaction(async (tx) => {
      const prospect = await tx.queryOne<{
        id: string;
        prospect_code: string;
        business_name: string;
        industry: string | null;
        contact_person: string | null;
        email: string | null;
        phone: string | null;
        website: string | null;
        location: string | null;
        city: string | null;
        potential_services: string | null;
        estimated_value: number;
        research_notes: string | null;
        do_not_contact: boolean | number;
        assigned_to: string | null;
        converted_lead_id: string | null;
      }>(`SELECT * FROM prospects WHERE id = $1 AND deleted_at IS NULL`, [id]);

      if (!prospect) throw new Error('Prospect not found');
      if (!hasPermission(user, 'prospects:read_all') && prospect.assigned_to !== user.id) {
        throw new Error('FORBIDDEN');
      }
      if (Boolean(prospect.do_not_contact)) {
        throw new Error('Cannot convert a Do Not Contact prospect to a Lead');
      }
      if (prospect.converted_lead_id) {
        return { leadId: prospect.converted_lead_id, alreadyConverted: true };
      }

      const leadId = newId();
      const leadCode = generateRecordCode('LD');
      const now = nowIso();

      await tx.execute(
        `INSERT INTO leads (
          id, lead_code, full_name, company_name, contact_person, email, phone, website_url,
          industry, location, city, interested_service, estimated_budget, source_key,
          enquiry_type, priority, status, assigned_to, notes, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)`,
        [
          leadId,
          leadCode,
          prospect.contact_person || prospect.business_name,
          prospect.business_name,
          prospect.contact_person || prospect.business_name,
          prospect.email,
          prospect.phone,
          prospect.website,
          prospect.industry,
          prospect.location,
          prospect.city,
          prospect.potential_services || 'Web Development',
          prospect.estimated_value ? `₹${prospect.estimated_value}` : null,
          'direct_outreach',
          'prospect_conversion',
          'High',
          'Interested',
          prospect.assigned_to || user.id,
          prospect.research_notes,
          now,
          now,
        ]
      );

      await tx.execute(
        `UPDATE prospects SET status = 'Converted to Lead', converted_lead_id = $1, updated_at = $2 WHERE id = $3`,
        [leadId, now, id]
      );

      await logActivity(
        {
          entityType: 'lead',
          entityId: leadId,
          activityType: 'system',
          title: `Converted from Prospect ${prospect.prospect_code}`,
          description: `${prospect.business_name} promoted from Prospects directory.`,
          createdBy: user.id,
        },
        tx
      );

      return { leadId, leadCode, alreadyConverted: false };
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'prospect.converted',
      entityType: 'prospect',
      entityId: id,
      details: { leadId: result.leadId },
    });

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Conversion failed';
    if (msg === 'FORBIDDEN') return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    if (msg.includes('not found')) return NextResponse.json({ error: msg }, { status: 404 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
