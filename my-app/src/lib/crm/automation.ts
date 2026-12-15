import { dbExecute, dbQuery, dbQueryOne, dbTransaction, newId, nowIso, type DbExecutor } from '@/lib/db';
import { logActivity, notifyAdminsAndOwners } from './activity';
import { generateRecordCode } from './codes';
import { buildAdminLeadAlertEmail, buildEnquiryAckEmail, sendCrmEmail } from './mailer';

interface AutomationRuleRow {
  key: string;
  is_active: boolean | number;
  config_json: string | Record<string, unknown>;
}

async function getRule(key: string): Promise<{ active: boolean; config: Record<string, unknown> }> {
  const row = await dbQueryOne<AutomationRuleRow>(
    `SELECT key, is_active, config_json FROM automation_rules WHERE key = $1`,
    [key]
  );
  if (!row) return { active: false, config: {} };
  let config: Record<string, unknown> = {};
  if (typeof row.config_json === 'string') {
    try {
      config = JSON.parse(row.config_json);
    } catch {
      config = {};
    }
  } else if (row.config_json) {
    config = row.config_json;
  }
  return { active: Boolean(row.is_active), config };
}

async function markRuleExecuted(key: string, tx?: DbExecutor): Promise<void> {
  const sql = `UPDATE automation_rules SET last_triggered_at = $1, execution_count = execution_count + 1, updated_at = $1 WHERE key = $2`;
  if (tx) {
    await tx.execute(sql, [nowIso(), key]);
  } else {
    await dbExecute(sql, [nowIso(), key]);
  }
}

export async function dispatchN8nWebhook(event: string, payload: Record<string, unknown>): Promise<void> {
  try {
    const integ = await dbQueryOne<{ is_enabled: boolean | number; config_json: string | Record<string, unknown> }>(
      `SELECT is_enabled, config_json FROM integrations WHERE key = 'n8n_webhook'`
    );
    if (!integ || !Boolean(integ.is_enabled)) return;
    const cfg = typeof integ.config_json === 'string' ? JSON.parse(integ.config_json) : integ.config_json;
    const url = (cfg?.webhookUrl as string) || process.env.N8N_WEBHOOK_URL;
    if (!url) return;

    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, timestamp: nowIso(), payload }),
    });
  } catch (err) {
    console.error('[Automation] n8n webhook failed:', err);
  }
}

/** Workflow 1: New Website Enquiry */
export async function runWebsiteEnquiryAutomation(params: {
  leadId: string;
  leadCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  companyName?: string | null;
  service: string;
  sourcePage?: string | null;
  assignedTo?: string | null;
}): Promise<void> {
  const rule = await getRule('new_website_enquiry');
  if (!rule.active) return;

  const hours = Number(rule.config.defaultFollowUpHours || 4);
  const due = new Date(Date.now() + hours * 3600 * 1000);
  const dueDate = due.toISOString().slice(0, 10);
  const dueTime = due.toTimeString().slice(0, 5);

  await dbExecute(
    `INSERT INTO follow_ups (id, lead_id, title, description, due_date, due_time, follow_up_type, priority, status, assigned_to)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      newId(),
      params.leadId,
      `Initial enquiry response — ${params.fullName}`,
      `Follow up on ${params.service} enquiry (${params.leadCode})`,
      dueDate,
      dueTime,
      params.phone ? 'Phone Call' : 'Email',
      'High',
      'Scheduled',
      params.assignedTo ?? null,
    ]
  );

  await dbExecute(`UPDATE leads SET next_follow_up_at = $1 WHERE id = $2`, [due.toISOString(), params.leadId]);

  await logActivity({
    entityType: 'lead',
    entityId: params.leadId,
    activityType: 'system',
    title: 'Website enquiry captured',
    description: `Lead ${params.leadCode} created from ${params.sourcePage || 'website'} with automated initial follow-up scheduled.`,
  });

  if (rule.config.notifyAdmins !== false) {
    await notifyAdminsAndOwners({
      ownerId: params.assignedTo,
      type: 'new_enquiry',
      title: `New Enquiry: ${params.fullName}`,
      message: `${params.service} enquiry received (${params.leadCode})`,
      linkUrl: `/dashboard/leads/${params.leadId}`,
    });
  }

  if (rule.config.sendAcknowledgement !== false && params.email) {
    await sendCrmEmail({
      to: params.email,
      subject: `We received your enquiry — ${params.leadCode} | IgniteX Solutions`,
      html: buildEnquiryAckEmail({
        name: params.fullName,
        enquiryCode: params.leadCode,
        service: params.service,
      }),
      relatedType: 'lead',
      relatedId: params.leadId,
    });
  }

  const adminNotifyEmail = process.env.ADMIN_EMAIL;
  if (adminNotifyEmail) {
    await sendCrmEmail({
      to: adminNotifyEmail,
      subject: `New CRM Lead: ${params.fullName} — ${params.service}`,
      html: buildAdminLeadAlertEmail({
        name: params.fullName,
        email: params.email || '—',
        phone: params.phone,
        company: params.companyName,
        service: params.service,
        sourcePage: params.sourcePage,
        leadCode: params.leadCode,
      }),
      relatedType: 'lead',
      relatedId: params.leadId,
    });
  }

  await markRuleExecuted('new_website_enquiry');
  void dispatchN8nWebhook('enquiry.submitted', params);
}

/** Workflow 2: New Manual Lead */
export async function runManualLeadAutomation(params: {
  leadId: string;
  leadCode: string;
  fullName: string;
  assignedTo?: string | null;
  createdBy?: string | null;
}): Promise<void> {
  const rule = await getRule('new_manual_lead');

  await logActivity({
    entityType: 'lead',
    entityId: params.leadId,
    activityType: 'system',
    title: 'Lead created manually',
    description: `Lead ${params.leadCode} added to GrowthOS.`,
    createdBy: params.createdBy,
  });

  if (params.assignedTo) {
    await notifyAdminsAndOwners({
      ownerId: params.assignedTo,
      type: 'lead_assigned',
      title: `Lead Assigned: ${params.fullName}`,
      message: `You were assigned lead ${params.leadCode}.`,
      linkUrl: `/dashboard/leads/${params.leadId}`,
    });
  }

  if (rule.active) {
    const hours = Number(rule.config.defaultFollowUpHours || 24);
    const due = new Date(Date.now() + hours * 3600 * 1000);
    await dbExecute(
      `INSERT INTO follow_ups (id, lead_id, title, description, due_date, due_time, follow_up_type, priority, status, assigned_to, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        newId(),
        params.leadId,
        `First outreach — ${params.fullName}`,
        `Automated follow-up scheduled for ${params.leadCode}`,
        due.toISOString().slice(0, 10),
        due.toTimeString().slice(0, 5),
        'Phone Call',
        'Medium',
        'Scheduled',
        params.assignedTo ?? params.createdBy ?? null,
        params.createdBy ?? null,
      ]
    );
    await markRuleExecuted('new_manual_lead');
  }
}

/** Workflow 4: Proposal Sent */
export async function runProposalSentAutomation(params: {
  proposalId: string;
  proposalCode: string;
  leadId?: string | null;
  dealId?: string | null;
  clientName: string;
  assignedTo?: string | null;
  actorId?: string | null;
}): Promise<void> {
  const rule = await getRule('proposal_sent_followup');
  const days = Number(rule.config.followUpDays || 3);
  const due = new Date(Date.now() + days * 86400 * 1000);

  if (params.leadId) {
    await dbExecute(
      `UPDATE leads SET status = 'Proposal Sent', last_contacted_at = $1, updated_at = $1 WHERE id = $2`,
      [nowIso(), params.leadId]
    );
    await logActivity({
      entityType: 'lead',
      entityId: params.leadId,
      activityType: 'proposal',
      title: `Proposal ${params.proposalCode} sent`,
      description: `Proposal sent to ${params.clientName}. Follow-up scheduled for ${due.toISOString().slice(0, 10)}.`,
      createdBy: params.actorId,
    });
  }

  if (params.dealId) {
    await dbExecute(
      `UPDATE deals SET stage = 'Proposal Sent', probability = 70, weighted_value = value * 0.70, updated_at = $1 WHERE id = $2`,
      [nowIso(), params.dealId]
    );
  }

  if (rule.active) {
    await dbExecute(
      `INSERT INTO follow_ups (id, lead_id, deal_id, title, description, due_date, due_time, follow_up_type, priority, status, assigned_to, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        newId(),
        params.leadId ?? null,
        params.dealId ?? null,
        `Proposal follow-up — ${params.clientName} (${params.proposalCode})`,
        `Check feedback and decision status on proposal ${params.proposalCode}.`,
        due.toISOString().slice(0, 10),
        '11:00',
        'Proposal Discussion',
        'High',
        'Scheduled',
        params.assignedTo ?? params.actorId ?? null,
        params.actorId ?? null,
      ]
    );
    await markRuleExecuted('proposal_sent_followup');
  }

  await notifyAdminsAndOwners({
    ownerId: params.assignedTo ?? params.actorId,
    type: 'proposal_sent',
    title: `Proposal Sent: ${params.proposalCode}`,
    message: `Proposal for ${params.clientName} marked as Sent.`,
    linkUrl: `/dashboard/proposals`,
  });
}

/** Workflow 5: Deal Won -> Atomic Client Conversion without duplicates */
export async function convertDealToWonAndClient(params: {
  dealId: string;
  actorId?: string | null;
}): Promise<{ clientId: string; clientCode: string; createdNewClient: boolean }> {
  return dbTransaction(async (tx) => {
    const deal = await tx.queryOne<{
      id: string;
      deal_code: string;
      title: string;
      lead_id: string | null;
      client_id: string | null;
      value: number;
      assigned_to: string | null;
    }>(`SELECT id, deal_code, title, lead_id, client_id, value, assigned_to FROM deals WHERE id = $1 AND deleted_at IS NULL`, [
      params.dealId,
    ]);

    if (!deal) throw new Error('Deal not found');

    const now = nowIso();
    await tx.execute(
      `UPDATE deals SET stage = 'Won', probability = 100, weighted_value = value, closed_at = $1, updated_at = $1 WHERE id = $2`,
      [now, deal.id]
    );

    let clientId = deal.client_id;
    let clientCode = '';
    let createdNewClient = false;

    if (!clientId && deal.lead_id) {
      const existingClient = await tx.queryOne<{ id: string; client_code: string }>(
        `SELECT id, client_code FROM clients WHERE lead_id = $1 AND deleted_at IS NULL`,
        [deal.lead_id]
      );
      if (existingClient) {
        clientId = existingClient.id;
        clientCode = existingClient.client_code;
      }
    }

    if (!clientId) {
      const lead = deal.lead_id
        ? await tx.queryOne<{
            id: string;
            full_name: string;
            company_name: string | null;
            email: string | null;
            phone: string | null;
            alternate_phone: string | null;
            website_url: string | null;
            industry: string | null;
            location: string | null;
            city: string | null;
            state: string | null;
            country: string | null;
            interested_service: string | null;
            assigned_to: string | null;
          }>(`SELECT * FROM leads WHERE id = $1`, [deal.lead_id])
        : null;

      clientId = newId();
      clientCode = generateRecordCode('CL');
      createdNewClient = true;

      await tx.execute(
        `INSERT INTO clients (id, client_code, lead_id, company_name, contact_name, email, phone, alternate_phone, website_url, industry, address, city, state, country, services_purchased, contract_value, start_date, status, assigned_to)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
        [
          clientId,
          clientCode,
          deal.lead_id,
          lead?.company_name || lead?.full_name || deal.title,
          lead?.full_name || deal.title,
          lead?.email ?? null,
          lead?.phone ?? null,
          lead?.alternate_phone ?? null,
          lead?.website_url ?? null,
          lead?.industry ?? null,
          lead?.location ?? null,
          lead?.city ?? null,
          lead?.state ?? null,
          lead?.country || 'India',
          lead?.interested_service || deal.title,
          Number(deal.value || 0),
          now.slice(0, 10),
          'Active',
          deal.assigned_to ?? lead?.assigned_to ?? params.actorId ?? null,
        ]
      );
    }

    await tx.execute(`UPDATE deals SET client_id = $1, updated_at = $2 WHERE id = $3`, [clientId, now, deal.id]);

    if (deal.lead_id) {
      await tx.execute(`UPDATE leads SET status = 'Won', updated_at = $1 WHERE id = $2`, [now, deal.lead_id]);
      await logActivity(
        {
          entityType: 'lead',
          entityId: deal.lead_id,
          activityType: 'status_change',
          title: 'Deal Won & Converted to Client',
          description: `Deal ${deal.deal_code} marked Won. Client record ${clientCode || clientId} linked.`,
          createdBy: params.actorId,
        },
        tx
      );
    }

    await logActivity(
      {
        entityType: 'client',
        entityId: clientId,
        activityType: 'system',
        title: createdNewClient ? 'Client converted from Won deal' : 'Won deal linked to client',
        description: `Deal ${deal.deal_code} (${deal.title}) closed at value ${deal.value}.`,
        createdBy: params.actorId,
      },
      tx
    );

    await notifyAdminsAndOwners(
      {
        ownerId: deal.assigned_to ?? params.actorId,
        type: 'deal_won',
        title: `Deal Won: ${deal.title}`,
        message: `${deal.deal_code} closed as Won. Client ${clientCode || ''} is ready for project onboarding.`,
        linkUrl: `/dashboard/clients/${clientId}`,
      },
      tx
    );

    await markRuleExecuted('deal_won_conversion', tx);
    return { clientId, clientCode, createdNewClient };
  });
}

/** Workflow 3: Evaluate overdue follow-up reminders */
export async function generateOverdueFollowUpNotifications(userId: string): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  const overdue = await dbQuery<{ id: string; title: string; due_date: string }>(
    `SELECT id, title, due_date FROM follow_ups
     WHERE status IN ('Scheduled', 'Rescheduled') AND due_date < $1
       AND (assigned_to = $2 OR assigned_to IS NULL)
     LIMIT 10`,
    [today, userId]
  );

  let created = 0;
  for (const f of overdue) {
    const existing = await dbQueryOne<{ id: string }>(
      `SELECT id FROM notifications WHERE user_id = $1 AND type = 'followup_overdue' AND message LIKE $2 AND created_at >= $3`,
      [userId, `%${f.id.slice(0, 8)}%`, `${today}T00:00:00`]
    );
    if (!existing) {
      await dbExecute(
        `INSERT INTO notifications (id, user_id, type, title, message, link_url)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          newId(),
          userId,
          'followup_overdue',
          'Overdue Follow-up',
          `${f.title} was due on ${f.due_date} [${f.id.slice(0, 8)}]`,
          '/dashboard/follow-ups',
        ]
      );
      created++;
    }
  }
  if (created > 0) await markRuleExecuted('lead_followup_reminder');
  return created;
}
