import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function NewIncident() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', severity: 'P3', assigned_team_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.teams.list().then(setTeams).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        severity: form.severity,
        assigned_team_id: form.assigned_team_id || undefined,
      };
      const inc = await api.incidents.create(payload);
      navigate(`/incidents/${inc.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold text-slate-100">Create Incident</h1>
      <p className="text-slate-400 mt-1">Report a new incident with severity and optional team assignment.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Title *</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className="w-full rounded-lg bg-slate-800 border border-slate-600 text-slate-100 px-4 py-2 focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
            placeholder="Brief incident title"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={4}
            className="w-full rounded-lg bg-slate-800 border border-slate-600 text-slate-100 px-4 py-2 focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
            placeholder="Details and impact"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Severity</label>
            <select
              value={form.severity}
              onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}
              className="w-full rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-4 py-2"
            >
              {['P0', 'P1', 'P2', 'P3', 'P4'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Assign to team</label>
            <select
              value={form.assigned_team_id}
              onChange={(e) => setForm((f) => ({ ...f, assigned_team_id: e.target.value }))}
              className="w-full rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-4 py-2"
            >
              <option value="">— Unassigned —</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-900 font-medium hover:bg-amber-400 disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Creating...' : 'Create Incident'}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-lg bg-slate-700 text-slate-200 font-medium hover:bg-slate-600 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
