import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { onIncidentCreated, onIncidentUpdated } from '../lib/socket';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [filters, setFilters] = useState({ status: '', severity: '', teamId: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.teams.list().then(setTeams).catch(() => {});
  }, []);

  const fetchIncidents = () => {
    setLoading(true);
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.severity) params.severity = filters.severity;
    if (filters.teamId) params.teamId = filters.teamId;
    return api.incidents.list(params)
      .then(setIncidents)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchIncidents();
  }, [filters.status, filters.severity, filters.teamId]);

  const fetchRef = useRef(fetchIncidents);
  fetchRef.current = fetchIncidents;
  useEffect(() => {
    const handler = () => fetchRef.current?.();
    const unsubCreate = onIncidentCreated(handler);
    const unsubUpdate = onIncidentUpdated(handler);
    return () => {
      unsubCreate();
      unsubUpdate();
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-100">Incidents</h1>
        <Link
          to="/incidents/new"
          className="px-4 py-2 rounded-lg bg-amber-500 text-slate-900 font-medium hover:bg-amber-400 transition-colors"
        >
          New Incident
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {['Open', 'Investigating', 'Mitigating', 'Resolved', 'Closed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={filters.severity}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
          className="rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-3 py-2 text-sm"
        >
          <option value="">All severities</option>
          {['P0', 'P1', 'P2', 'P3', 'P4'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={filters.teamId}
          onChange={(e) => setFilters((f) => ({ ...f, teamId: e.target.value }))}
          className="rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-3 py-2 text-sm"
        >
          <option value="">All teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-slate-500 py-8">Loading...</div>
      ) : (
        <div className="rounded-xl border border-slate-700/50 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-800/80">
              <tr>
                <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Title</th>
                <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Severity</th>
                <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Status</th>
                <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Team</th>
                <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Reported</th>
                <th className="w-20" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {incidents.map((inc) => (
                <tr key={inc.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <Link to={`/incidents/${inc.id}`} className="text-slate-200 hover:text-amber-400 font-medium">
                      {inc.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3"><SeverityBadge severity={inc.severity} /></td>
                  <td className="px-4 py-3"><StatusBadge status={inc.status} /></td>
                  <td className="px-4 py-3 text-slate-400">{inc.assigned_team_name || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 text-sm font-mono">
                    {new Date(inc.reported_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/incidents/${inc.id}`} className="text-amber-400 hover:text-amber-300 text-sm font-medium">
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {incidents.length === 0 && (
            <div className="p-8 text-center text-slate-500">No incidents match your filters.</div>
          )}
        </div>
      )}
    </div>
  );
}
