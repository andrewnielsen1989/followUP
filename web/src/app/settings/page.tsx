'use client';

import { useEffect, useState } from 'react';

const MODELS = [
  { value: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 — balanced (recommended)' },
  { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5 — fastest, cheapest' },
  { value: 'claude-opus-4-8', label: 'Claude Opus 4.8 — most capable' },
];

export default function SettingsPage() {
  const [model, setModel] = useState('claude-sonnet-4-6');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/config').then(r => r.json()).then(d => {
      setModel(d.model);
      setHasApiKey(d.hasApiKey);
    });
  }, []);

  async function save() {
    const body: Record<string, string> = { model };
    if (apiKey.trim()) body.apiKey = apiKey.trim();
    await fetch('/api/config', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setApiKey('');
    setHasApiKey(true);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">Configure your API key and model.</p>
      </div>

      <div className="space-y-4 bg-slate-900 rounded-xl p-6 border border-slate-800">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Anthropic API Key</label>
          <div className="flex items-center gap-2">
            <input
              type="password"
              placeholder={hasApiKey ? '••••••••••••••••' : 'sk-ant-...'}
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {hasApiKey && <span className="text-xs text-green-400 whitespace-nowrap">✓ Set</span>}
          </div>
          <p className="text-xs text-slate-500 mt-1">Leave blank to keep existing key.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Model</label>
          <select
            value={model}
            onChange={e => setModel(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {MODELS.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>

        <button
          onClick={save}
          className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
        >
          {saved ? '✓ Saved' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
