import { useState, useEffect } from 'react';
import { api } from '../api';

export default function EscalationRules() {
  const [rules, setRules] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.escalationRules.list(), api.teams.list()])
      .then(([r, t]) => {
        setRules(r);
        setTeams(t);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (severity, sla_minutes, escalate_to_team_id) => {
    setSaving(severity);
    setError(null);
    try {
      await api.escalationRules.update(severity, { sla_minutes, escalate_to_team_id: escalate_to_team_id || null });
      setRules(await api.escalationRules.list());
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <div className="text-slate-500 py-8">Loading rules...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Escalation Rules</h1>
        <p className="text-slate-400 mt-1">SLA (minutes) per severity. Incidents are escalated to the selected team after SLA breach.</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-700/50 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-800/80">
            <tr>
              <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Severity</th>
              <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">SLA (minutes)</th>
              <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Escalate to team</th>
              <th className="w-24" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {['P0', 'P1', 'P2', 'P3', 'P4'].map((sev) => {
              const rule = rules.find((r) => r.severity === sev);
              return (
                <RuleRow
                  key={sev}
                  severity={sev}
                  rule={rule}
                  teams={teams}
                  onSave={handleSave}
                  saving={saving === sev}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RuleRow({ severity, rule, teams, onSave, saving }) {
  const [sla, setSla] = useState(rule?.sla_minutes ?? 60);
  const [teamId, setTeamId] = useState(rule?.escalate_to_team_id || '');

  useEffect(() => {
    setSla(rule?.sla_minutes ?? 60);
    setTeamId(rule?.escalate_to_team_id || '');
  }, [rule]);

  return (
    <tr className="hover:bg-slate-800/30">
      <td className="px-4 py-3 font-mono font-medium text-slate-200">{severity}</td>
      <td className="px-4 py-3">
        <input
          type="number"
          min={1}
          value={sla}
          onChange={(e) => setSla(parseInt(e.target.value, 10) || 0)}
          className="w-24 rounded bg-slate-700 border border-slate-600 text-slate-100 px-2 py-1.5 text-sm font-mono"
        />
      </td>
      <td className="px-4 py-3">
        <select
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          className="rounded bg-slate-700 border border-slate-600 text-slate-200 px-3 py-1.5 text-sm min-w-[180px]"
        >
          <option value="">— None —</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3">
        <button
          type="button"
          onClick={() => onSave(severity, sla, teamId || null)}
          disabled={saving}
          className="text-amber-400 hover:text-amber-300 text-sm font-medium disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      </td>
    </tr>
  );
}
