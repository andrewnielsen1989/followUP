import { WorkItemStatus } from '@/lib/types';

const COLORS: Record<WorkItemStatus, string> = {
  backlog:   'bg-slate-700 text-slate-300',
  active:    'bg-blue-600/30 text-blue-300 border border-blue-700',
  paused:    'bg-amber-600/20 text-amber-300',
  completed: 'bg-green-600/20 text-green-300',
  archived:  'bg-slate-800 text-slate-500',
};

export default function StatusBadge({ status }: { status: WorkItemStatus }) {
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${COLORS[status]}`}>
      {status}
    </span>
  );
}
