import { dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import { getAiClient } from '@/lib/ai/gateway';
import { logActivity } from '@/lib/crm/activity';
import { sendCrmEmail } from '@/lib/crm/mailer';
import { escapeHtml } from '@/lib/security/rate-limit';
import type { AiQualificationOutput, GeneratedOutreachDraft, WebsiteAuditResult } from './types';

type DraftType = GeneratedOutreachDraft['draftType'];

function inferDraftType(recommendedService?: string | null): DraftType {
  const s = (recommendedService || '').toLowerCase();
  if (s.includes('redesign') || s.includes('web')) return 'website_redesign';
  if (s.includes('seo')) return 'seo_audit';
  if (s.includes('ai') || s.includes('automation')) return 'ai_automation';
  if (s.includes('marketing')) return 'digital_marketing';
  return 'business_intro';
}

function buildDeterministicDrafts(params: {
  businessName: string;
  contactPerson?: string | null;
  city?: string | null;
  recommendedService: string;
  observations: string[];
  draftType: DraftType;
}): GeneratedOutreachDraft[] {
  const greetingName = params.contactPerson || `${params.businessName} Team`;
  const locationText = params.city ? ` in ${params.city}` : '';
  const obs1 =
    params.observations[0] ||
    (params.draftType === 'website_redesign'
      ? 'several opportunities to sharpen mobile experience and enquiry capture on your website'
      : 'clear room to strengthen your local search visibility and customer enquiry flow');
  const obs2 = params.observations[1];

  const points = obs2 ? [obs1, obs2] : [obs1];

  const emailSubject =
    params.draftType === 'seo_audit'
      ? `Quick SEO observation for ${params.businessName}`
      : params.draftType === 'website_redesign'
      ? `Idea to boost enquiries for ${params.businessName}`
      : `Digital growth idea for ${params.businessName}`;

  const emailBody = `Hello ${greetingName},

I'm reaching out from IgniteX Solutions (Jamshedpur). We reviewed ${params.businessName}${locationText} while researching local businesses in your space.

Two quick, factual observations we noticed:
- ${obs1}${obs2 ? `\n- ${obs2}` : ''}

Addressing this through targeted ${params.recommendedService} can help turn more local searches and website visitors into direct enquiries.

If you're open to it, I'd be happy to share a short 5-minute walkthrough tailored for ${params.businessName} — no obligation. Would sometime this week work for a quick call?

Warm regards,
IgniteX Solutions
https://www.ignitexsolution.com | +91 8935860306

(If you prefer not to receive follow-up messages from us, simply reply "Opt out" and we will update our records immediately.)`;

  const whatsappBody = `Hi ${greetingName}, this is IgniteX Solutions (Jamshedpur). We noticed ${obs1} for ${params.businessName} and believe ${params.recommendedService} could help you capture more enquiries${locationText}. Happy to share a quick 1-page summary if you'd like — let us know!`;

  return [
    {
      channel: 'email',
      draftType: params.draftType,
      subject: emailSubject,
      body: emailBody,
      personalizedPoints: points,
      recommendedService: params.recommendedService,
    },
    {
      channel: 'whatsapp',
      draftType: params.draftType,
      subject: null,
      body: whatsappBody,
      personalizedPoints: points,
      recommendedService: params.recommendedService,
    },
  ];
}

export async function generateOutreachDraftsForProspect(params: {
  prospectId: string;
  businessName: string;
  contactPerson?: string | null;
  industry?: string | null;
  city?: string | null;
  email?: string | null;
  phone?: string | null;
  doNotContact?: boolean;
  audit?: WebsiteAuditResult | null;
  qualification: AiQualificationOutput;
  draftType?: DraftType;
}): Promise<{ createdIds: string[] }> {
  if (params.doNotContact) {
    throw new Error('Cannot generate outreach for a Do Not Contact prospect.');
  }

  const recommendedService = params.qualification.recommendedServices[0] || 'Website Development';
  const draftType = params.draftType || inferDraftType(recommendedService);

  const verifiedObservations: string[] = [];
  if (params.audit?.findings?.length) {
    for (const f of params.audit.findings.slice(0, 2)) {
      verifiedObservations.push(`${f.finding} (${f.evidence})`);
    }
  } else if (params.qualification.identifiedNeeds.length > 0) {
    verifiedObservations.push(params.qualification.identifiedNeeds[0]);
  }

  let drafts: GeneratedOutreachDraft[] | null = null;
  const ai = getAiClient();

  if (ai) {
    try {
      const prompt = `Draft two polite, non-spammy B2B outreach messages (one email, one short WhatsApp draft) from IgniteX Solutions to ${params.businessName}.
Rules:
- Reference ONLY these verified observations (never invent claims): ${JSON.stringify(verifiedObservations)}
- Recommend service: ${recommendedService}
- City: ${params.city || 'India'}, Industry: ${params.industry || 'Business'}
- Include polite opt-out note in email and soft non-pushy CTA.
- Keep WhatsApp under 360 characters.
Return JSON:
{
  "emailSubject": string,
  "emailBody": string,
  "whatsappBody": string
}`;

      const completion = await ai.client.chat.completions.create({
        model: ai.defaultModel,
        messages: [
          { role: 'system', content: 'You write respectful, concise Indian B2B agency outreach grounded strictly in verified facts. Return JSON only.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
        max_tokens: 650,
      });

      const raw = completion.choices[0]?.message?.content || '';
      const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
      const s = cleaned.indexOf('{');
      const e = cleaned.lastIndexOf('}');
      if (s !== -1 && e > s) {
        const parsed = JSON.parse(cleaned.slice(s, e + 1)) as Record<string, unknown>;
        if (parsed.emailBody && parsed.whatsappBody) {
          drafts = [
            {
              channel: 'email',
              draftType,
              subject: String(parsed.emailSubject || `Idea for ${params.businessName}`),
              body: String(parsed.emailBody),
              personalizedPoints: verifiedObservations,
              recommendedService,
            },
            {
              channel: 'whatsapp',
              draftType,
              subject: null,
              body: String(parsed.whatsappBody),
              personalizedPoints: verifiedObservations,
              recommendedService,
            },
          ];
        }
      }
    } catch {
      // Fall back cleanly to evidence-based templates
    }
  }

  if (!drafts) {
    drafts = buildDeterministicDrafts({
      businessName: params.businessName,
      contactPerson: params.contactPerson,
      city: params.city,
      recommendedService,
      observations: verifiedObservations,
      draftType,
    });
  }

  const createdIds: string[] = [];
  const now = nowIso();
  for (const d of drafts) {
    const id = newId();
    await dbExecute(
      `INSERT INTO outreach_drafts (
        id, prospect_id, channel, draft_type, subject, body, personalized_points_json,
        recommended_service, approval_status, recipient_address, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
      [
        id,
        params.prospectId,
        d.channel,
        d.draftType,
        d.subject,
        d.body,
        JSON.stringify(d.personalizedPoints),
        d.recommendedService,
        'Pending Approval',
        d.channel === 'email' ? params.email ?? null : params.phone ?? null,
        now,
      ]
    );
    createdIds.push(id);
  }

  await dbExecute(
    `UPDATE prospects SET
      outreach_status = 'Pending Approval',
      status = CASE WHEN status IN ('Discovered', 'Researching', 'Qualified', 'Ready for Outreach', 'Needs Review') THEN 'Outreach Drafted' ELSE status END,
      updated_at = $1
     WHERE id = $2`,
    [now, params.prospectId]
  );

  return { createdIds };
}

export async function sendApprovedEmailDraft(params: {
  draftId: string;
  actorId: string;
}): Promise<{ ok: boolean; error?: string }> {
  const draft = await dbQueryOne<{
    id: string;
    prospect_id: string;
    channel: string;
    subject: string | null;
    body: string;
    approval_status: string;
    recipient_address: string | null;
    business_name: string;
    email: string | null;
    do_not_contact: boolean | number;
  }>(
    `SELECT d.*, p.business_name, p.email, p.do_not_contact
     FROM outreach_drafts d
     JOIN prospects p ON p.id = d.prospect_id
     WHERE d.id = $1`,
    [params.draftId]
  );

  if (!draft) return { ok: false, error: 'Outreach draft not found' };
  if (Boolean(draft.do_not_contact)) {
    return { ok: false, error: 'Blocked: prospect is marked Do Not Contact' };
  }
  if (draft.approval_status !== 'Approved') {
    return { ok: false, error: 'Human approval is required before sending any outreach draft.' };
  }
  if (draft.channel !== 'email') {
    return { ok: false, error: 'Only approved email drafts can be dispatched via email.' };
  }

  const recipient = draft.recipient_address || draft.email;
  if (!recipient) {
    return { ok: false, error: 'Prospect has no verified email address on record.' };
  }

  const html = `<div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">${escapeHtml(draft.body).replace(/\n/g, '<br/>')}</div>`;
  const result = await sendCrmEmail({
    to: recipient,
    subject: draft.subject || `IgniteX Solutions — ${draft.business_name}`,
    html,
    text: draft.body,
    relatedType: 'prospect',
    relatedId: draft.prospect_id,
    sentBy: params.actorId,
  });

  if (!result.sent) {
    return { ok: false, error: result.error || 'Email delivery failed (check Resend/SMTP credentials).' };
  }

  const now = nowIso();
  await dbExecute(
    `UPDATE outreach_drafts SET approval_status = 'Sent', sent_at = $1, sent_by = $2, updated_at = $1 WHERE id = $3`,
    [now, params.actorId, draft.id]
  );
  await dbExecute(
    `UPDATE prospects SET outreach_status = 'Sent', status = 'Contacted', last_outreach_at = $1, updated_at = $1 WHERE id = $2`,
    [now, draft.prospect_id]
  );
  await logActivity({
    entityType: 'prospect',
    entityId: draft.prospect_id,
    activityType: 'email',
    title: `Approved outreach email sent`,
    description: `Sent to ${recipient}: "${draft.subject || ''}"`,
    createdBy: params.actorId,
  });

  return { ok: true };
}
