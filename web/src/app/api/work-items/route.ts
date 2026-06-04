import { NextResponse } from 'next/server';
import * as store from '@/lib/store';
import { WorkItem } from '@/lib/types';

export async function GET() {
  const items = store.workItems.getAll();
  const allTasks = store.tasks.getAll();
  return NextResponse.json(items.map(wi => ({
    ...wi,
    taskCount: allTasks.filter(t => t.workItemId === wi.id).length,
    doneCount: allTasks.filter(t => t.workItemId === wi.id && t.status === 'done').length,
  })));
}

export async function POST(req: Request) {
  const body = await req.json();
  const item: WorkItem = {
    id: store.nextId(),
    title: body.title,
    description: body.description ?? '',
    status: body.status ?? 'backlog',
    tags: body.tags ?? [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.workItems.create(item);
  return NextResponse.json(item, { status: 201 });
}
