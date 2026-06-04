import { NextResponse } from 'next/server';
import * as store from '@/lib/store';
import { Task } from '@/lib/types';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  return NextResponse.json(store.tasks.getByWorkItem(Number(params.id)));
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();
  const task: Task = {
    id: store.nextId(),
    workItemId: Number(params.id),
    title: body.title,
    description: body.description ?? '',
    status: 'todo',
    priority: body.priority ?? 'medium',
    dueDate: body.dueDate || undefined,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.tasks.create(task);
  return NextResponse.json(task, { status: 201 });
}
