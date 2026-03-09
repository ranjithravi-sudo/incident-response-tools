import { useState, useEffect } from 'react';
import { api } from '../api';

const CAUSE_CATEGORIES = [
  'Infrastructure',
  'Configuration',
  'Code defect',
  'Third-party',
  'Human error',
  'Capacity',
  'Security',
  'Other',
];

export default function RCAForm({ incidentId, initialRca, onSaved }) {
  const [form, setForm] = useState({
    summary: '',
    cause_category: '',
    contributing_factors: '',
    resolution_steps: '',
    prevention_actions: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (initialRca) {
      setForm({
        summary: initialRca.summary || '',
        cause_category: initialRca.cause_category || '',
        contributing_factors: initialRca.contributing_factors || '',
        resolution_steps: initialRca.resolution_steps || '',
        prevention_actions: initialRca.prevention_actions || '',
      });
    }
  }, [initialRca]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      await api.rca.save(incidentId, form);
      setMessage('RCA saved.');
      onSaved?.();
    } catch (err) {
      setMessage({ error: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-5">
      <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">Root Cause Analysis</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-slate-500 mb-1">Summary</label>
          <textarea
            value={form.summary}
            onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
            rows={2}
            className="w-full rounded-lg bg-slate-700 border border-slate-600 text-slate-100 px-3 py-2 text-sm"
            placeholder="Brief summary of root cause"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Cause category</label>
          <select
            value={form.cause_category}
            onChange={(e) => setForm((f) => ({ ...f, cause_category: e.target.value }))}
            className="w-full rounded-lg bg-slate-700 border border-slate-600 text-slate-200 px-3 py-2 text-sm"
          >
            <option value="">— Select —</option>
            {CAUSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Contributing factors</label>
          <textarea
            value={form.contributing_factors}
            onChange={(e) => setForm((f) => ({ ...f, contributing_factors: e.target.value }))}
            rows={2}
            className="w-full rounded-lg bg-slate-700 border border-slate-600 text-slate-100 px-3 py-2 text-sm"
            placeholder="What contributed to the incident?"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Resolution steps</label>
          <textarea
            value={form.resolution_steps}
            onChange={(e) => setForm((f) => ({ ...f, resolution_steps: e.target.value }))}
            rows={2}
            className="w-full rounded-lg bg-slate-700 border border-slate-600 text-slate-100 px-3 py-2 text-sm"
            placeholder="Steps taken to resolve"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Prevention actions</label>
          <textarea
            value={form.prevention_actions}
            onChange={(e) => setForm((f) => ({ ...f, prevention_actions: e.target.value }))}
            rows={2}
            className="w-full rounded-lg bg-slate-700 border border-slate-600 text-slate-100 px-3 py-2 text-sm"
            placeholder="Actions to prevent recurrence"
          />
        </div>
        {message && (
          <p className={message.error ? 'text-red-400 text-sm' : 'text-emerald-400 text-sm'}>
            {message.error || message}
          </p>
        )}
        <button
          type="submit"
          disabled={saving}
          className="w-full px-3 py-2 rounded-lg bg-amber-500/20 text-amber-400 text-sm font-medium hover:bg-amber-500/30 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save RCA'}
        </button>
      </form>
    </section>
  );
}
