'use client';

import { WorkItem } from '@/lib/types';
import StatusBadge from './StatusBadge';

type Props = {
  item: WorkItem & { taskCount: number; doneCount: number };
  onUpdated: () => void;
};

export default function WorkItemCard({ item }: Props) {
  const progress = item.taskCount > 0 ? Math.round((item.doneCount / item.taskCount) * 100) : null;

  return (
    <a
      href={`/work-items/${item.id}`}
      className="block bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-slate-600 transition-colors group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors line-clamp-2">
          {item.title}
        </h3>
        <StatusBadge status={item.status} />
      </div>

      {item.description && (
        <p className="text-xs text-slate-400 line-clamp-2 mb-3">{item.description}</p>
      )}

      {item.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {item.tags.map(tag => (
            <span key={tag} className="text-xs bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="text-xs text-slate-500">
        {item.taskCount === 0 ? (
          'No tasks'
        ) : (
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>{item.doneCount}/{item.taskCount} tasks done</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </div>
    </a>
  );
}
