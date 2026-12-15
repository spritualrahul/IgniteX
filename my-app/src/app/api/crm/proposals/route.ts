import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, dbTransaction, newId, nowIso } from '@/lib/db';
import { PROPOSAL_STATUSES } from '@/lib/db/types';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode } from '@/lib/crm/codes';
import { sendCrmEmail } from '@/lib/crm/mailer';
import { convertDealToWonAndClient, runProposalSentAutomation } from '@/lib/crm/automation';
import { escapeHtml } from '@/lib/security/rate-limit';

const proposalItemSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(1000).optional().nullable(),
  quantity: z.coerce.number().min(0.01).default(1),
  unit_price: z.coerce.number().min(0).default(0),
});

const createProposalSchema = z.object({
  lead_id: z.string().uuid().optional().nullable().or(z.literal('')),
  deal_id: z.string().uuid().optional().nullable().or(z.literal('')),
  client_id: z.string().uuid().optional().nullable().or(z.literal('')),
  client_name: z.string().trim().min(1).max(160),
  company_name: z.string().trim().max(200).optional().nullable(),
  client_email: z.string().trim().email().max(255).optional().nullable().or(z.literal('')),
  client_phone: z.string().trim().max(40).optional().nullable(),
  service: z.string().trim().min(1).max(160),
  project_title: z.string().trim().min(1).max(220),
  description: z.string().max(5000).optional().nullable(),
  scope_of_work: z.string().max(8000).optional().nullable(),
  deliverables: z.array(z.string()).optional(),
  timeline: z.string().max(120).optional().nullable(),
  tax_rate: z.coerce.number().min(0).max(100).default(18),
  currency: z.string().max(10).default('INR'),
  payment_milestones: z.array(z.object({ label: z.string(), percentage: z.coerce.number() })).optional(),
  terms_conditions: z.string().max(5000).optional().nullable(),
  valid_until: z.string().optional().nullable(),
  items: z.array(proposalItemSchema).min(1),
  parent_proposal_id: z.string().uuid().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiAuth('proposals:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const proposals = await dbQuery<Record<string, unknown>>(
    `SELECT p.*, u.name AS creator_name
     FROM proposals p
     LEFT JOIN users u ON u.id = p.created_by
     WHERE p.deleted_at IS NULL
     ORDER BY p.created_at DESC`
  );

  for (const prop of proposals) {
    const items = await dbQuery(
      `SELECT * FROM proposal_items WHERE proposal_id = $1 ORDER BY sort_order ASC`,
      [prop.id as string]
    );
    prop.items = items;
  }

  return NextResponse.json({ items: proposals });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('proposals:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    const body = await req.json();
    const parsed = createProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid proposal payload' }, { status: 400 });
    }
    const d = parsed.data;

    const subtotal = d.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
    const taxAmount = Number(((subtotal * d.tax_rate) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

    let version = 1;
    if (d.parent_proposal_id) {
      const parent = await dbQueryOne<{ version: number }>(`SELECT version FROM proposals WHERE id = $1`, [
        d.parent_proposal_id,
      ]);
      if (parent) version = Number(parent.version) + 1;
    }

    const propId = newId();
    const propCode = generateRecordCode('PROP');
    const now = nowIso();

    await dbTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO proposals (
          id, proposal_code, lead_id, deal_id, client_id, client_name, company_name,
          client_email, client_phone, service, project_title, description, scope_of_work,
          deliverables_json, timeline, subtotal, tax_rate, tax_amount, total_amount, currency,
          payment_milestones_json, terms_conditions, valid_until, status, version,
          parent_proposal_id, created_by, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13,
          $14, $15, $16, $17, $18, $19, $20,
          $21, $22, $23, $24, $25,
          $26, $27, $28, $29
        )`,
        [
          propId,
          propCode,
          d.lead_id || null,
          d.deal_id || null,
          d.client_id || null,
          d.client_name,
          d.company_name || null,
          d.client_email || null,
          d.client_phone || null,
          d.service,
          d.project_title,
          d.description || null,
          d.scope_of_work || null,
          JSON.stringify(d.deliverables || []),
          d.timeline || null,
          subtotal,
          d.tax_rate,
          taxAmount,
          totalAmount,
          d.currency,
          JSON.stringify(d.payment_milestones || []),
          d.terms_conditions || null,
          d.valid_until || null,
          'Draft',
          version,
          d.parent_proposal_id || null,
          user.id,
          now,
          now,
        ]
      );

      for (let i = 0; i < d.items.length; i++) {
        const it = d.items[i];
        await tx.execute(
          `INSERT INTO proposal_items (id, proposal_id, title, description, quantity, unit_price, amount, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [newId(), propId, it.title, it.description || null, it.quantity, it.unit_price, it.quantity * it.unit_price, i]
        );
      }

      if (d.parent_proposal_id) {
        await tx.execute(`UPDATE proposals SET status = 'Revised', updated_at = $1 WHERE id = $2`, [
          now,
          d.parent_proposal_id,
        ]);
      }
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'proposal.created',
      entityType: 'proposal',
      entityId: propId,
      details: { propCode, totalAmount },
    });

    const item = await dbQueryOne(`SELECT * FROM proposals WHERE id = $1`, [propId]);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('[CRM Proposals POST] Error:', err);
    return NextResponse.json({ error: 'Failed to create proposal' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('proposals:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const id = body.id as string;
  if (!id) return NextResponse.json({ error: 'Proposal id required' }, { status: 400 });

  const existing = await dbQueryOne<{
    id: string;
    proposal_code: string;
    lead_id: string | null;
    deal_id: string | null;
    client_name: string;
    client_email: string | null;
    project_title: string;
    total_amount: number;
    currency: string;
    status: string;
  }>(`SELECT * FROM proposals WHERE id = $1 AND deleted_at IS NULL`, [id]);

  if (!existing) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });

  const now = nowIso();
  const action = body.action as string | undefined;

  if (action === 'send') {
    let emailResult: { sent: boolean; provider: string; error?: string } | null = null;
    if (existing.client_email) {
      emailResult = await sendCrmEmail({
        to: existing.client_email,
        subject: `Proposal ${existing.proposal_code}: ${existing.project_title} | IgniteX Solutions`,
        html: `
          <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;">
            <div style="background: #0f172a; color: #fff; padding: 20px 24px;">
              <h2 style="margin:0;">IgniteX Solutions — Project Proposal</h2>
              <p style="margin:4px 0 0; font-size:13px; color:#cbd5e1;">Reference: ${escapeHtml(existing.proposal_code)}</p>
            </div>
            <div style="padding:24px; color:#0f172a; font-size:14px; line-height:1.6;">
              <p>Hi ${escapeHtml(existing.client_name)},</p>
              <p>Please find your quotation for <strong>${escapeHtml(existing.project_title)}</strong>.</p>
              <p><strong>Total Proposal Value:</strong> ${escapeHtml(existing.currency)} ${Number(existing.total_amount).toLocaleString('en-IN')}</p>
              <p>Reply directly to this email or contact us at +91 8935860306 to confirm or discuss any revisions.</p>
            </div>
          </div>
        `,
        relatedType: 'proposal',
        relatedId: existing.id,
        sentBy: user.id,
      });
    }

    await dbExecute(`UPDATE proposals SET status = 'Sent', sent_at = $1, updated_at = $1 WHERE id = $2`, [now, id]);

    await runProposalSentAutomation({
      proposalId: id,
      proposalCode: existing.proposal_code,
      leadId: existing.lead_id,
      dealId: existing.deal_id,
      clientName: existing.client_name,
      actorId: user.id,
    });

    const item = await dbQueryOne(`SELECT * FROM proposals WHERE id = $1`, [id]);
    return NextResponse.json({ item, emailResult });
  }

  if (action === 'accept') {
    await dbExecute(`UPDATE proposals SET status = 'Accepted', responded_at = $1, updated_at = $1 WHERE id = $2`, [
      now,
      id,
    ]);

    let dealId = existing.deal_id;
    if (!dealId) {
      dealId = newId();
      await dbExecute(
        `INSERT INTO deals (id, deal_code, title, lead_id, stage, value, probability, weighted_value, assigned_to, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          dealId,
          generateRecordCode('DL'),
          existing.project_title,
          existing.lead_id,
          'Negotiation',
          existing.total_amount,
          85,
          existing.total_amount * 0.85,
          user.id,
          now,
          now,
        ]
      );
      await dbExecute(`UPDATE proposals SET deal_id = $1 WHERE id = $2`, [dealId, id]);
    }

    const conversion = await convertDealToWonAndClient({ dealId, actorId: user.id });
    const item = await dbQueryOne(`SELECT * FROM proposals WHERE id = $1`, [id]);
    return NextResponse.json({ item, conversion });
  }

  if (body.status && PROPOSAL_STATUSES.includes(body.status)) {
    await dbExecute(
      `UPDATE proposals SET status = $1, responded_at = COALESCE(responded_at, $2), updated_at = $2 WHERE id = $3`,
      [body.status, ['Accepted', 'Rejected'].includes(body.status) ? now : null, id]
    );
  }

  const item = await dbQueryOne(`SELECT * FROM proposals WHERE id = $1`, [id]);
  return NextResponse.json({ item });
}
