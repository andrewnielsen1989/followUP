'use client';

import { useState } from 'react';
import { ArtifactType } from '@/lib/types';

const TYPES: { value: ArtifactType; label: string }[] = [
  { value: 'file', label: 'File — local file path' },
  { value: 'link', label: 'Link — URL' },
  { value: 'note', label: 'Note — free-form text' },
];

export default function ArtifactForm({
  workItemId,
  onSaved,
  onCancel,
}: {
  workItemId: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState<ArtifactType>('note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const contentLabel = type === 'file' ? 'File path' : type === 'link' ? 'URL' : 'Note text';

  async function save() {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    await fetch(`/api/work-items/${workItemId}/artifacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, title: title.trim(), content: content.trim(), description: description.trim() || undefined }),
    });
    setSaving(false);
    onSaved();
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1">Type</label>
        <select
          value={type}
          onChange={e => setType(e.target.value as ArtifactType)}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1">Label / Title *</label>
        <input
          autoFocus
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1">{contentLabel} *</label>
        {type === 'note' ? (
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            rows={4}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        ) : (
          <input
            value={content}
            onChange={e => setContent(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        )}
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1">Description</label>
        <input
          value={description}
          onChange={e => setDescription(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <div className="flex gap-2 pt-2">
        <button
          onClick={save}
          disabled={saving || !title.trim() || !content.trim()}
          className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
        >
          {saving ? 'Saving...' : 'Add Artifact'}
        </button>
        <button onClick={onCancel} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
          Cancel
        </button>
      </div>
    </div>
  );
}
