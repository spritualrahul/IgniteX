import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiAuth } from '@/lib/auth/session';
import { getAiClient, getAiProviderInfo, listNeonGatewayModels } from '@/lib/ai/gateway';

const draftSchema = z.object({
  prompt: z.string().trim().min(3).max(2000),
  model: z.string().trim().optional(),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const info = getAiProviderInfo();
  if (info.provider === 'gemini') {
    return NextResponse.json({
      provider: 'gemini',
      defaultModel: info.defaultModel,
      ok: true,
      models: [{ id: info.defaultModel, name: info.defaultModel, owned_by: 'google', enabled: true }],
      enabledCount: 1,
    });
  }

  const catalog = await listNeonGatewayModels();
  return NextResponse.json({
    provider: info.provider,
    defaultModel: info.defaultModel,
    ...catalog,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const ai = getAiClient();
  if (!ai) {
    return NextResponse.json(
      { error: 'AI Gateway is not configured (NEON_AI_GATEWAY_TOKEN or OPENAI_API_KEY missing).' },
      { status: 503 }
    );
  }

  const body = await req.json();
  const parsed = draftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid prompt is required.' }, { status: 400 });
  }

  try {
    const completion = await ai.client.chat.completions.create({
      model: parsed.data.model || ai.defaultModel,
      messages: [
        {
          role: 'system',
          content:
            'You are the IgniteX GrowthOS sales & proposal assistant. Write concise, professional B2B follow-up messages and scope summaries.',
        },
        { role: 'user', content: parsed.data.prompt },
      ],
      max_tokens: 400,
    });

    return NextResponse.json({
      provider: ai.provider,
      model: parsed.data.model || ai.defaultModel,
      text: completion.choices[0]?.message?.content || '',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI Gateway request failed';
    return NextResponse.json({ error: message, provider: ai.provider }, { status: 502 });
  }
}
