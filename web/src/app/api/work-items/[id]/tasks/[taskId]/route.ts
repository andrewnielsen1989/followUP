import { NextResponse } from 'next/server';
import * as store from '@/lib/store';

export async function PUT(req: Request, { params }: { params: { taskId: string } }) {
  const body = await req.json();
  const updated = store.tasks.update(Number(params.taskId), body);
  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_: Request, { params }: { params: { taskId: string } }) {
  const ok = store.tasks.delete(Number(params.taskId));
  if (!ok) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
