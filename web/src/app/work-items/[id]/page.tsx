'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { WorkItem, Task, Artifact } from '@/lib/types';
import TaskRow from '@/components/TaskRow';
import ArtifactRow from '@/components/ArtifactRow';
import Modal from '@/components/Modal';
import TaskForm from '@/components/TaskForm';
import ArtifactForm from '@/components/ArtifactForm';
import WorkItemForm from '@/components/WorkItemForm';
import StatusBadge from '@/components/StatusBadge';

export default function WorkItemDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<WorkItem | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showArtifactForm, setShowArtifactForm] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [aiLoading, setAiLoading] = useState<'tasks' | 'progress' | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<Array<{ title: string; description: string; priority: string }> | null>(null);

  async function fetchAll() {
    const [wi, t, a] = await Promise.all([
      fetch(`/api/work-items/${id}`).then(r => r.json()),
      fetch(`/api/work-items/${id}/tasks`).then(r => r.json()),
      fetch(`/api/work-items/${id}/artifacts`).then(r => r.json()),
    ]);
    setItem(wi);
    setTasks(t);
    setArtifacts(a);
  }

  useEffect(() => { fetchAll(); }, [id]);

  async function deleteItem() {
    if (!confirm('Delete this work item and all its tasks/artifacts?')) return;
    await fetch(`/api/work-items/${id}`, { method: 'DELETE' });
    router.push('/');
  }

  async function runAi(action: 'tasks' | 'progress') {
    setAiLoading(action);
    setAiResult(null);
    setAiSuggestions(null);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: action === 'tasks' ? 'generate-tasks' : 'progress', workItemId: id }),
      });
      const data = await res.json();
      if (data.error) { setAiResult(`Error: ${data.error}`); return; }
      if (action === 'tasks') setAiSuggestions(data.suggestions);
      else setAiResult(data.recommendation);
    } finally {
      setAiLoading(null);
    }
  }

  async function acceptSuggestions(selected: number[]) {
    if (!aiSuggestions) return;
    for (const idx of selected) {
      const s = aiSuggestions[idx];
      await fetch(`/api/work-items/${id}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s),
      });
    }
    setAiSuggestions(null);
    fetchAll();
  }

  if (!item) return <div className="text-slate-500 text-center py-16">Loading...</div>;

  const done = tasks.filter(t => t.status === 'done').length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <a href="/" className="text-sm text-slate-400 hover:text-slate-200 mb-2 inline-block">← Back</a>
          <h1 className="text-2xl font-bold text-white">{item.title}</h1>
          {item.description && <p className="text-slate-400 mt-1">{item.description}</p>}
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <StatusBadge status={item.status} />
            {item.tags.map(tag => (
              <span key={tag} className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">{tag}</span>
            ))}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setShowEdit(true)} className="px-3 py-1.5 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors">
            Edit
          </button>
          <button onClick={deleteItem} className="px-3 py-1.5 text-xs rounded-lg bg-red-900/40 hover:bg-red-800/60 text-red-300 transition-colors">
            Delete
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => runAi('tasks')}
          disabled={!!aiLoading}
          className="px-3 py-1.5 text-xs rounded-lg bg-violet-700 hover:bg-violet-600 text-white transition-colors disabled:opacity-50"
        >
          {aiLoading === 'tasks' ? 'Generating...' : 'AI: Suggest Tasks'}
        </button>
        <button
          onClick={() => runAi('progress')}
          disabled={!!aiLoading}
          className="px-3 py-1.5 text-xs rounded-lg bg-violet-700 hover:bg-violet-600 text-white transition-colors disabled:opacity-50"
        >
          {aiLoading === 'progress' ? 'Thinking...' : 'AI: Progress Advice'}
        </button>
      </div>

      {aiResult && (
        <div className="bg-violet-950/50 border border-violet-800 rounded-xl p-4 text-sm text-slate-200 whitespace-pre-wrap">
          <p className="text-xs text-violet-400 font-medium mb-2">AI Recommendation</p>
          {aiResult}
          <button onClick={() => setAiResult(null)} className="mt-3 text-xs text-slate-500 hover:text-slate-300">Dismiss</button>
        </div>
      )}

      {aiSuggestions && (
        <AiSuggestionsPanel
          suggestions={aiSuggestions}
          onAccept={acceptSuggestions}
          onDismiss={() => setAiSuggestions(null)}
        />
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">
            Tasks <span className="text-slate-500 font-normal normal-case ml-1">{done}/{tasks.length} done</span>
          </h2>
          <button onClick={() => setShowTaskForm(true)} className="text-xs text-blue-400 hover:text-blue-300">+ Add task</button>
        </div>
        {tasks.length === 0 ? (
          <p className="text-sm text-slate-500">No tasks yet.</p>
        ) : (
          <div className="space-y-2">
            {tasks.map(t => (
              <TaskRow key={t.id} task={t} workItemId={id} onUpdated={fetchAll} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Artifacts</h2>
          <button onClick={() => setShowArtifactForm(true)} className="text-xs text-blue-400 hover:text-blue-300">+ Add artifact</button>
        </div>
        {artifacts.length === 0 ? (
          <p className="text-sm text-slate-500">No artifacts yet.</p>
        ) : (
          <div className="space-y-2">
            {artifacts.map(a => (
              <ArtifactRow key={a.id} artifact={a} workItemId={id} onDeleted={fetchAll} />
            ))}
          </div>
        )}
      </section>

      <Modal open={showTaskForm} onClose={() => setShowTaskForm(false)} title="Add Task">
        <TaskForm workItemId={id} onSaved={() => { setShowTaskForm(false); fetchAll(); }} onCancel={() => setShowTaskForm(false)} />
      </Modal>

      <Modal open={showArtifactForm} onClose={() => setShowArtifactForm(false)} title="Add Artifact">
        <ArtifactForm workItemId={id} onSaved={() => { setShowArtifactForm(false); fetchAll(); }} onCancel={() => setShowArtifactForm(false)} />
      </Modal>

      <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Edit Work Item">
        <WorkItemForm item={item} onSaved={() => { setShowEdit(false); fetchAll(); }} onCancel={() => setShowEdit(false)} />
      </Modal>
    </div>
  );
}

function AiSuggestionsPanel({
  suggestions,
  onAccept,
  onDismiss,
}: {
  suggestions: Array<{ title: string; description: string; priority: string }>;
  onAccept: (selected: number[]) => void;
  onDismiss: () => void;
}) {
  const [selected, setSelected] = useState<Set<number>>(new Set(suggestions.map((_, i) => i)));

  function toggle(i: number) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  const PRIORITY_COLORS: Record<string, string> = {
    low: 'text-slate-400', medium: 'text-blue-400', high: 'text-amber-400', urgent: 'text-red-400',
  };

  return (
    <div className="bg-violet-950/50 border border-violet-800 rounded-xl p-4 space-y-3">
      <p className="text-xs text-violet-400 font-medium">AI Suggested Tasks — select to add</p>
      <div className="space-y-2">
        {suggestions.map((s, i) => (
          <label key={i} className="flex items-start gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={selected.has(i)}
              onChange={() => toggle(i)}
              className="mt-0.5 accent-violet-500"
            />
            <div>
              <span className="text-sm text-slate-200">{s.title}</span>
              <span className={`ml-2 text-xs ${PRIORITY_COLORS[s.priority] ?? 'text-slate-400'}`}>{s.priority}</span>
              {s.description && <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>}
            </div>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onAccept([...selected])}
          className="px-3 py-1.5 text-xs rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
        >
          Add Selected ({selected.size})
        </button>
        <button onClick={onDismiss} className="text-xs text-slate-500 hover:text-slate-300">Dismiss</button>
      </div>
    </div>
  );
}
