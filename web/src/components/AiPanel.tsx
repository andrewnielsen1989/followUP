'use client';

import { useState } from 'react';

export default function AiPanel({ onClose }: { onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'recommendations' }),
      });
      const data = await res.json();
      if (data.error) setError(data.error);
      else setResult(data.recommendation);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {!result && !error && (
        <p className="text-sm text-slate-400">
          Get AI-powered recommendations across all your active work items.
        </p>
      )}

      {error && (
        <div className="bg-red-950/40 border border-red-800 rounded-lg p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-slate-800 rounded-lg p-4 text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
          {result}
        </div>
      )}

      <div className="flex gap-2">
        {!result ? (
          <button
            onClick={run}
            disabled={loading}
            className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
          >
            {loading ? 'Analysing...' : 'Get Recommendations'}
          </button>
        ) : (
          <button
            onClick={run}
            disabled={loading}
            className="py-2 px-4 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-slate-200 text-sm transition-colors"
          >
            Refresh
          </button>
        )}
        <button onClick={onClose} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
          {result ? 'Done' : 'Cancel'}
        </button>
      </div>
    </div>
  );
}
