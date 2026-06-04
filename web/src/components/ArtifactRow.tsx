'use client';

import { Artifact } from '@/lib/types';

const TYPE_ICONS: Record<string, string> = { file: '📁', link: '🔗', note: '📝' };

export default function ArtifactRow({
  artifact,
  workItemId,
  onDeleted,
}: {
  artifact: Artifact;
  workItemId: string;
  onDeleted: () => void;
}) {
  async function remove() {
    if (!confirm('Remove this artifact?')) return;
    await fetch(`/api/work-items/${workItemId}/artifacts/${artifact.id}`, { method: 'DELETE' });
    onDeleted();
  }

  const contentEl = artifact.type === 'link'
    ? <a href={artifact.content} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:underline truncate">{artifact.content}</a>
    : <span className="text-xs text-slate-400 truncate">{artifact.content}</span>;

  return (
    <div className="flex items-start gap-3 bg-slate-900/50 border border-slate-800 rounded-lg p-3">
      <span className="text-base leading-none mt-0.5">{TYPE_ICONS[artifact.type]}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-200">{artifact.title}</p>
        {contentEl}
        {artifact.description && <p className="text-xs text-slate-500 mt-0.5">{artifact.description}</p>}
      </div>
      <button onClick={remove} className="text-xs text-slate-600 hover:text-red-400 transition-colors">✕</button>
    </div>
  );
}
