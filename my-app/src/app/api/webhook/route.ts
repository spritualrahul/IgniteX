import { NextRequest, NextResponse } from 'next/server';
import { dbQueryOne } from '@/lib/db';
import { logActivity, notifyAdminsAndOwners } from '@/lib/crm/activity';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'ignitex_whatsapp_webhook_2024';

  if (mode === 'subscribe' && token === verifyToken) {
    console.log('Webhook verified successfully!');
    return new NextResponse(challenge, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
      },
    });
  }

  console.error('Webhook verification failed. Token mismatch.');
  return new NextResponse('Forbidden', { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Parse Meta WhatsApp Cloud API incoming messages or status updates if present
    const entry = body?.entry?.[0]?.changes?.[0]?.value;
    const incomingMessages = entry?.messages as Array<{ from?: string; text?: { body?: string }; id?: string }> | undefined;
    if (Array.isArray(incomingMessages)) {
      for (const msg of incomingMessages) {
        const fromDigits = (msg.from || '').replace(/\D/g, '');
        const last10 = fromDigits.slice(-10);
        if (last10.length >= 10) {
          const lead = await dbQueryOne<{ id: string; full_name: string; assigned_to: string | null }>(
            `SELECT id, full_name, assigned_to FROM leads WHERE deleted_at IS NULL AND phone LIKE $1 LIMIT 1`,
            [`%${last10}`]
          );
          if (lead) {
            await logActivity({
              entityType: 'lead',
              entityId: lead.id,
              activityType: 'whatsapp',
              title: 'Incoming WhatsApp message received',
              description: msg.text?.body || 'Media/interactive message received via webhook.',
              metadata: { messageId: msg.id, from: msg.from },
            });
            await notifyAdminsAndOwners({
              ownerId: lead.assigned_to,
              type: 'whatsapp_incoming',
              title: `WhatsApp Reply: ${lead.full_name}`,
              message: msg.text?.body || 'New incoming WhatsApp message',
              linkUrl: `/dashboard/leads/${lead.id}`,
            });
          }
        }
      }
    }

    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    console.error('Error handling WhatsApp webhook post:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
