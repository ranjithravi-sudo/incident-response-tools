import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { onIncidentCreated, onIncidentUpdated } from '../lib/socket';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import SlaTimer from '../components/SlaTimer';

export default function Dashboard() {
  const [data, setData] = useState({ activeIncidents: [], countsByStatus: {} });
  const [metrics, setMetrics] = useState({ mttaMinutes: null, mttrMinutes: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = () =>
    Promise.all([api.incidents.dashboard(), api.incidents.metrics()])
      .then(([dash, m]) => {
        setData(dash);
        setMetrics(m);
      })
      .catch((err) => setError(err.message));

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  useEffect(() => {
    const handler = () => refreshRef.current?.();
    const unsubCreate = onIncidentCreated(handler);
    const unsubUpdate = onIncidentUpdated(handler);
    return () => {
      unsubCreate();
      unsubUpdate();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-slate-500">Loading dashboard...</div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3">
        {error}
      </div>
    );
  }

  const { activeIncidents, countsByStatus } = data;
  const total = Object.values(countsByStatus).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Incident Dashboard</h1>
        <p className="text-slate-400 mt-1">Active incidents and key metrics</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="MTTA (min)" value={metrics.mttaMinutes != null ? `${metrics.mttaMinutes}` : '—'} />
        <MetricCard label="MTTR (min)" value={metrics.mttrMinutes != null ? `${metrics.mttrMinutes}` : '—'} />
        <MetricCard label="Active" value={activeIncidents.length} />
        <MetricCard label="Total Incidents" value={total} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {['Open', 'Investigating', 'Mitigating', 'Resolved', 'Closed'].map((status) => (
          <div
            key={status}
            className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4 text-center"
          >
            <div className="text-2xl font-mono font-semibold text-slate-100">
              {countsByStatus[status] ?? 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">{status}</div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-medium text-slate-200 mb-4">Active Incidents</h2>
        {activeIncidents.length === 0 ? (
          <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-8 text-center text-slate-500">
            No active incidents.
          </div>
        ) : (
          <div className="rounded-xl border border-slate-700/50 overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-800/80">
                <tr>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Title</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Severity</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Team</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">SLA</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-4 py-3">Reported</th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {activeIncidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <Link to={`/incidents/${inc.id}`} className="text-slate-200 hover:text-amber-400 font-medium">
                        {inc.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3"><SeverityBadge severity={inc.severity} /></td>
                    <td className="px-4 py-3"><StatusBadge status={inc.status} /></td>
                    <td className="px-4 py-3 text-slate-400">{inc.assigned_team_name || '—'}</td>
                    <td className="px-4 py-3">
                      <SlaTimer slaDeadline={inc.sla_deadline} reportedAt={inc.reported_at} status={inc.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-sm font-mono">
                      {new Date(inc.reported_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/incidents/${inc.id}`}
                        className="text-amber-400 hover:text-amber-300 text-sm font-medium"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-5">
      <div className="text-slate-400 text-sm">{label}</div>
      <div className="text-2xl font-mono font-semibold text-slate-100 mt-1">{value}</div>
    </div>
  );
}
