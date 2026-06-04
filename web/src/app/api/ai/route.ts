import { NextResponse } from 'next/server';
import * as store from '@/lib/store';
import * as llm from '@/lib/llm';

export async function POST(req: Request) {
  const body = await req.json();
  const { action, workItemId } = body;

  try {
    if (action === 'generate-tasks') {
      const item = store.workItems.getById(Number(workItemId));
      if (!item) return NextResponse.json({ error: 'Work item not found' }, { status: 404 });
      const existing = store.tasks.getByWorkItem(item.id);
      const suggestions = await llm.generateTasks(item, existing);
      return NextResponse.json({ suggestions });
    }

    if (action === 'progress') {
      const item = store.workItems.getById(Number(workItemId));
      if (!item) return NextResponse.json({ error: 'Work item not found' }, { status: 404 });
      const itemTasks = store.tasks.getByWorkItem(item.id);
      const recommendation = await llm.getProgressRecommendation(item, itemTasks);
      return NextResponse.json({ recommendation });
    }

    if (action === 'recommendations') {
      const items = store.workItems.getAll().filter(w => w.status !== 'archived');
      const allTasks = store.tasks.getAll();
      const recommendation = await llm.getOverallRecommendations(items, allTasks);
      return NextResponse.json({ recommendation });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
