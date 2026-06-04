'use client';

import { useState } from 'react';
import { Task, TaskStatus, TaskPriority } from '@/lib/types';

const STATUS_COLORS: Record<TaskStatus, string> = {
  todo:        'text-slate-400',
  in_progress: 'text-blue-400',
  done:        'text-green-400',
  blocked:     'text-red-400',
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low:    'text-slate-500',
  medium: 'text-blue-400',
  high:   'text-amber-400',
  urgent: 'text-red-400',
};

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done', 'blocked'];

export default function TaskRow({
  task,
  workItemId,
  onUpdated,
}: {
  task: Task;
  workItemId: string;
  onUpdated: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<TaskStatus>(task.status);

  async function updateStatus(newStatus: TaskStatus) {
    setStatus(newStatus);
    await fetch(`/api/work-items/${workItemId}/tasks/${task.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    onUpdated();
  }

  async function deleteTask() {
    await fetch(`/api/work-items/${workItemId}/tasks/${task.id}`, { method: 'DELETE' });
    onUpdated();
  }

  return (
    <div className="flex items-start gap-3 bg-slate-900/50 border border-slate-800 rounded-lg p-3">
      <input
        type="checkbox"
        checked={status === 'done'}
        onChange={e => updateStatus(e.target.checked ? 'done' : 'todo')}
        className="mt-0.5 accent-blue-500 cursor-pointer"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-sm ${status === 'done' ? 'line-through text-slate-500' : 'text-slate-200'}`}>
            {task.title}
          </span>
          <span className={`text-xs ${PRIORITY_COLORS[task.priority]}`}>{task.priority}</span>
          {task.dueDate && <span className="text-xs text-slate-500">due {task.dueDate}</span>}
        </div>
        {task.description && <p className="text-xs text-slate-500 mt-0.5">{task.description}</p>}
        {editing && (
          <select
            value={status}
            onChange={e => { updateStatus(e.target.value as TaskStatus); setEditing(false); }}
            className="mt-2 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none"
            autoFocus
            onBlur={() => setEditing(false)}
          >
            {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setEditing(v => !v)}
          className={`text-xs px-1.5 py-0.5 rounded ${STATUS_COLORS[status]} hover:bg-slate-700 transition-colors`}
        >
          {status.replace('_', ' ')}
        </button>
        <button onClick={deleteTask} className="text-xs text-slate-600 hover:text-red-400 transition-colors ml-1">✕</button>
      </div>
    </div>
  );
}
