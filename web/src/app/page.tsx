'use client';

import { useEffect, useState } from 'react';
import { WorkItem, WorkItemStatus } from '@/lib/types';
import WorkItemCard from '@/components/WorkItemCard';
import Modal from '@/components/Modal';
import WorkItemForm from '@/components/WorkItemForm';
import AiPanel from '@/components/AiPanel';

type WorkItemWithCounts = WorkItem & { taskCount: number; doneCount: number };

const STATUS_FILTERS: { label: string; value: WorkItemStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Backlog', value: 'backlog' },
  { label: 'Paused', value: 'paused' },
  { label: 'Completed', value: 'completed' },
  { label: 'Archived', value: 'archived' },
];

export default function Dashboard() {
  const [items, setItems] = useState<WorkItemWithCounts[]>([]);
  const [filter, setFilter] = useState<WorkItemStatus | 'all'>('all');
  const [showNew, setShowNew] = useState(false);
  const [showAi, setShowAi] = useState(false);
  const [loading, setLoading] = useState(true);

  async function fetchItems() {
    const res = await fetch('/api/work-items');
    const data = await res.json();
    setItems(data);
    setLoading(false);
  }

  useEffect(() => { fetchItems(); }, []);

  const filtered = filter === 'all' ? items : items.filter(i => i.status === filter);

  const counts = {
    all: items.length,
    active: items.filter(i => i.status === 'active').length,
    backlog: items.filter(i => i.status === 'backlog').length,
    paused: items.filter(i => i.status === 'paused').length,
    completed: items.filter(i => i.status === 'completed').length,
    archived: items.filter(i => i.status === 'archived').length,
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Work Items</h1>
          <p className="text-sm text-slate-400 mt-1">
            {items.length} total &bull; {counts.active} active
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAi(true)}
            className="px-3 py-2 text-sm rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
          >
            AI Recommendations
          </button>
          <button
            onClick={() => setShowNew(true)}
            className="px-3 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
          >
            + New Work Item
          </button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {STATUS_FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              filter === f.value
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
            }`}
          >
            {f.label}
            {f.value !== 'all' && (
              <span className="ml-1 opacity-70">{counts[f.value]}</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-500">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          {filter === 'all' ? (
            <p>No work items yet. <button onClick={() => setShowNew(true)} className="text-blue-400 hover:underline">Create one.</button></p>
          ) : (
            <p>No {filter} items.</p>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(item => (
            <WorkItemCard key={item.id} item={item} onUpdated={fetchItems} />
          ))}
        </div>
      )}

      <Modal open={showNew} onClose={() => setShowNew(false)} title="New Work Item">
        <WorkItemForm
          onSaved={() => { setShowNew(false); fetchItems(); }}
          onCancel={() => setShowNew(false)}
        />
      </Modal>

      <Modal open={showAi} onClose={() => setShowAi(false)} title="AI Recommendations">
        <AiPanel onClose={() => setShowAi(false)} />
      </Modal>
    </div>
  );
}
