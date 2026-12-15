import { NextRequest, NextResponse } from 'next/server';

const STRIPPED_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'keep-alive',
  'upgrade',
  'x-forwarded-host',
  'x-forwarded-port',
  'x-forwarded-proto',
  'x-forwarded-for',
]);

async function proxyToNeonAuth(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) {
    return NextResponse.json(
      { error: 'Neon Auth is not configured (NEON_AUTH_BASE_URL missing).' },
      { status: 503 }
    );
  }

  const { path } = await context.params;
  const subPath = path.join('/');
  const incomingUrl = new URL(req.url);
  const targetUrl = `${baseUrl.replace(/\/+$/, '')}/${subPath}${incomingUrl.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!STRIPPED_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  if (!headers.has('origin')) {
    headers.set('origin', incomingUrl.origin);
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: 'manual',
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const bodyText = await req.text();
    if (bodyText) init.body = bodyText;
  }

  try {
    const upstream = await fetch(targetUrl, init);
    const resHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (key.toLowerCase() !== 'content-encoding' && key.toLowerCase() !== 'content-length') {
        resHeaders.append(key, value);
      }
    });

    const body = await upstream.arrayBuffer();
    return new NextResponse(body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch (err) {
    console.error('[Neon Auth Proxy] Error:', err);
    return NextResponse.json({ error: 'Unable to reach Neon Auth service.' }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyToNeonAuth(req, ctx);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyToNeonAuth(req, ctx);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyToNeonAuth(req, ctx);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyToNeonAuth(req, ctx);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyToNeonAuth(req, ctx);
}
