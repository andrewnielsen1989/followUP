import { NextResponse } from 'next/server';
import * as store from '@/lib/store';

export async function DELETE(_: Request, { params }: { params: { artifactId: string } }) {
  const ok = store.artifacts.delete(Number(params.artifactId));
  if (!ok) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
