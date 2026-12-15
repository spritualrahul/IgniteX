import OpenAI from 'openai';

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function isNeonAiGatewayConfigured(): boolean {
  return Boolean(process.env.NEON_AI_GATEWAY_BASE_URL && process.env.NEON_AI_GATEWAY_TOKEN);
}

export type AiProvider = 'gemini' | 'neon_ai_gateway' | 'openai' | 'unconfigured';

export function getAiProviderInfo(): {
  provider: AiProvider;
  baseURL?: string;
  defaultModel: string;
} {
  if (isGeminiConfigured()) {
    return {
      provider: 'gemini',
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      defaultModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    };
  }
  if (isNeonAiGatewayConfigured()) {
    return {
      provider: 'neon_ai_gateway',
      baseURL: `${process.env.NEON_AI_GATEWAY_BASE_URL!.replace(/\/+$/, '')}/v1`,
      defaultModel: process.env.NEON_AI_MODEL || 'gpt-5-mini',
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      defaultModel: 'gpt-3.5-turbo',
    };
  }
  return { provider: 'unconfigured', defaultModel: '' };
}

export function getAiClient(): { client: OpenAI; provider: Exclude<AiProvider, 'unconfigured'>; defaultModel: string } | null {
  const info = getAiProviderInfo();
  if (info.provider === 'gemini') {
    return {
      client: new OpenAI({
        apiKey: process.env.GEMINI_API_KEY,
        baseURL: info.baseURL,
      }),
      provider: 'gemini',
      defaultModel: info.defaultModel,
    };
  }
  if (info.provider === 'neon_ai_gateway') {
    return {
      client: new OpenAI({
        apiKey: process.env.NEON_AI_GATEWAY_TOKEN,
        baseURL: info.baseURL,
      }),
      provider: 'neon_ai_gateway',
      defaultModel: info.defaultModel,
    };
  }
  if (info.provider === 'openai') {
    return {
      client: new OpenAI({ apiKey: process.env.OPENAI_API_KEY }),
      provider: 'openai',
      defaultModel: info.defaultModel,
    };
  }
  return null;
}

export interface GatewayModelSummary {
  id: string;
  name?: string;
  owned_by?: string;
  enabled?: boolean;
  unavailable_reason?: string;
  recovery_url?: string;
}

export async function listNeonGatewayModels(): Promise<{
  ok: boolean;
  models: GatewayModelSummary[];
  enabledCount: number;
  error?: string;
}> {
  if (!isNeonAiGatewayConfigured()) {
    return { ok: false, models: [], enabledCount: 0, error: 'Neon AI Gateway env vars not configured' };
  }

  try {
    const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL!.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/v1/models`, {
      headers: {
        Authorization: `Bearer ${process.env.NEON_AI_GATEWAY_TOKEN}`,
      },
      cache: 'no-store',
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, models: [], enabledCount: 0, error: data?.error?.message || `HTTP ${res.status}` };
    }
    const models = (data?.data || []) as GatewayModelSummary[];
    const enabledCount = models.filter((m) => m.enabled).length;
    return { ok: true, models, enabledCount };
  } catch (err) {
    return {
      ok: false,
      models: [],
      enabledCount: 0,
      error: err instanceof Error ? err.message : 'Failed to reach Neon AI Gateway',
    };
  }
}
