import { NextResponse } from 'next/server';
import { getAiClient } from '@/lib/ai/gateway';

type RequestBody = {
  message: string;
  service?: string;
};

export async function POST(req: Request) {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return NextResponse.json(
      { message: 'Chat API is not available during build' },
      { status: 503 }
    );
  }

  try {
    const ai = getAiClient();
    if (!ai) {
      return NextResponse.json(
        {
          response:
            "I'm currently offline while our AI Gateway credentials are being configured. Please use the callback option or contact us at +91 8935860306!",
        },
        { status: 200 }
      );
    }

    const { message, service } = (await req.json()) as RequestBody;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    let systemPrompt =
      'You are a helpful customer support assistant for IgniteX, a digital solutions company. ';

    if (service) {
      systemPrompt += `The user is interested in ${service}. `;
      systemPrompt += `Provide specific information about our ${service} services. `;
      systemPrompt += `If the user asks about pricing, explain that our solutions are customized and you'll connect them with a specialist. `;
    } else {
      systemPrompt +=
        'Help the user understand our services and guide them to select a service they might be interested in. ';
    }

    systemPrompt += 'Be friendly, professional, and concise in your responses. ';
    systemPrompt +=
      'If the user wants to talk to a human or get a callback, guide them to use the call back feature.';

    const response = await ai.client.chat.completions.create({
      model: ai.defaultModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 250,
    });

    let aiResponse =
      response.choices[0]?.message?.content || "I'm sorry, I couldn't process your request.";

    if (service && !aiResponse.includes('Let me know') && !aiResponse.includes('feel free to ask')) {
      aiResponse +=
        '\n\nWould you like me to connect you with one of our specialists or would you like to schedule a callback?';
    }

    return NextResponse.json({ response: aiResponse, provider: ai.provider });
  } catch (error) {
    console.error('Error in chat API:', error);
    const status = (error as { status?: number })?.status;
    if (status === 402 || status === 403) {
      return NextResponse.json(
        {
          response:
            'Our AI assistant requires AI Gateway credits to be enabled on the Neon billing plan. Meanwhile, you can request a callback or contact us at +91 8935860306!',
          unavailable_reason: 'paid_plan_required',
        },
        { status: 200 }
      );
    }
    return NextResponse.json(
      { error: 'An error occurred while processing your request' },
      { status: 500 }
    );
  }
}
