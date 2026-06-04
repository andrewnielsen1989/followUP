import { NextResponse } from 'next/server';
import { loadConfig, saveConfig } from '@/lib/settings';

export async function GET() {
  const config = loadConfig();
  return NextResponse.json({ model: config.model, hasApiKey: !!config.apiKey });
}

export async function PUT(req: Request) {
  const body = await req.json();
  if (body.apiKey !== undefined) saveConfig({ apiKey: body.apiKey });
  if (body.model !== undefined) saveConfig({ model: body.model });
  return NextResponse.json({ ok: true });
}
