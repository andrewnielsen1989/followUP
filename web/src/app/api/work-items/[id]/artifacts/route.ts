import { NextResponse } from 'next/server';
import * as store from '@/lib/store';
import { Artifact } from '@/lib/types';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  return NextResponse.json(store.artifacts.getByWorkItem(Number(params.id)));
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();
  const artifact: Artifact = {
    id: store.nextId(),
    workItemId: Number(params.id),
    type: body.type,
    title: body.title,
    content: body.content,
    description: body.description || undefined,
    createdAt: new Date().toISOString(),
  };
  store.artifacts.create(artifact);
  return NextResponse.json(artifact, { status: 201 });
}
