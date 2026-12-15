import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiAuth } from '@/lib/auth/session';
import { logActivity } from '@/lib/crm/activity';

const whatsappActionSchema = z.object({
  mode: z.enum(['open_link', 'send_template']),
  entityType: z.enum(['lead', 'prospect', 'client']).default('lead'),
  entityId: z.string().uuid(),
  phone: z.string().trim().min(7),
  message: z.string().trim().max(1000).optional(),
  templateName: z.string().trim().optional(),
  templateParams: z.array(z.string()).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const parsed = whatsappActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid WhatsApp request' }, { status: 400 });
  }

  const d = parsed.data;
  let cleanPhone = d.phone.replace(/\D/g, '');
  if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;

  if (d.mode === 'open_link') {
    const prefill = encodeURIComponent(d.message || 'Hi! Reaching out from IgniteX Solutions regarding your enquiry.');
    const waUrl = `https://wa.me/${cleanPhone}?text=${prefill}`;

    // Explicitly log that a link was opened (NEVER claim a WhatsApp message was delivered)
    await logActivity({
      entityType: d.entityType,
      entityId: d.entityId,
      activityType: 'whatsapp',
      title: 'WhatsApp chat link opened',
      description: `Opened wa.me/${cleanPhone} with pre-filled draft. (Manual send in WhatsApp app)`,
      createdBy: user.id,
    });

    return NextResponse.json({ success: true, waUrl, status: 'link_opened' });
  }

  // Official WhatsApp Business Platform API template message
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return NextResponse.json(
      {
        error: 'WhatsApp Business Platform credentials (WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID) are not configured.',
        configured: false,
      },
      { status: 400 }
    );
  }

  const templateName = d.templateName || process.env.WHATSAPP_TEMPLATE_NAME || 'hello_world';
  const payload: Record<string, unknown> = {
    messaging_product: 'whatsapp',
    to: cleanPhone,
    type: 'template',
    template: {
      name: templateName,
      language: { code: 'en_US' },
      ...(d.templateParams && d.templateParams.length > 0
        ? {
            components: [
              {
                type: 'body',
                parameters: d.templateParams.map((t) => ({ type: 'text', text: t })),
              },
            ],
          }
        : {}),
    },
  };

  const res = await fetch(`https://graph.facebook.com/v18.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    return NextResponse.json(
      { error: data?.error?.message || 'WhatsApp API delivery failed', details: data },
      { status: 502 }
    );
  }

  await logActivity({
    entityType: d.entityType,
    entityId: d.entityId,
    activityType: 'whatsapp',
    title: `WhatsApp template "${templateName}" sent`,
    description: `Message ID: ${data?.messages?.[0]?.id || 'accepted by Meta'}`,
    createdBy: user.id,
  });

  return NextResponse.json({ success: true, messageId: data?.messages?.[0]?.id, status: 'template_sent' });
}
