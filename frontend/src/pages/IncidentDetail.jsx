import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { subscribeIncident } from '../lib/socket';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import SlaTimer from '../components/SlaTimer';
import IncidentTimeline from '../components/IncidentTimeline';
import RCAForm from '../components/RCAForm';

const STATUSES = ['Open', 'Investigating', 'Mitigating', 'Resolved', 'Closed'];

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [teams, setTeams] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [rca, setRca] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [newTeamId, setNewTeamId] = useState('');
  const [timelineNote, setTimelineNote] = useState('');
  const [addingTimeline, setAddingTimeline] = useState(false);

  const load = () => {
    Promise.all([
      api.incidents.get(id),
      api.teams.list(),
      api.timeline.list(id),
      api.rca.get(id),
    ])
      .then(([inc, teamList, tl, r]) => {
        setIncident(inc);
        setTeams(teamList);
        setTimeline(tl);
        setRca(r);
        setNewStatus(inc.status);
        setNewTeamId(inc.assigned_team_id || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), [id]);

  useEffect(() => {
    if (!id) return;
    const unsubscribe = subscribeIncident(id, {
      incident_updated: (updated) => {
        if (updated.id === id) {
          api.incidents.get(id).then((full) => {
            setIncident(full);
            setNewStatus(full.status);
            setNewTeamId(full.assigned_team_id || '');
          });
        }
      },
      timeline_updated: (payload) => {
        if (payload.incidentId === id) {
          api.timeline.list(id).then(setTimeline);
        }
      },
    });
    return unsubscribe;
  }, [id]);

  const handleStatusChange = async () => {
    if (!incident || newStatus === incident.status) return;
    setUpdating(true);
    try {
      const updated = await api.incidents.update(id, { status: newStatus });
      setIncident(updated);
      setTimeline(await api.timeline.list(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleTeamChange = async () => {
    if (!incident || newTeamId === (incident.assigned_team_id || '')) return;
    setUpdating(true);
    try {
      const updated = await api.incidents.update(id, { assigned_team_id: newTeamId || null });
      setIncident(updated);
      setTimeline(await api.timeline.list(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleAddTimeline = async (e) => {
    e.preventDefault();
    if (!timelineNote.trim()) return;
    setAddingTimeline(true);
    try {
      await api.timeline.add(id, {
        event_type: 'note',
        description: timelineNote.trim(),
        created_by: 'User',
      });
      setTimeline(await api.timeline.list(id));
      setTimelineNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingTimeline(false);
    }
  };

  const onRcaSaved = () => {
    api.rca.get(id).then(setRca);
  };

  if (loading) return <div className="text-slate-500 py-8">Loading incident...</div>;
  if (error && !incident) return <div className="text-red-400">{error}</div>;
  if (!incident) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-slate-200 text-sm mb-2">
            ← Back
          </button>
          <h1 className="text-2xl font-semibold text-slate-100">{incident.title}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <span className="text-slate-500 text-sm font-mono">
              Reported {new Date(incident.reported_at).toLocaleString()}
            </span>
            {incident.escalated_at && (
              <span className="text-amber-400 text-xs font-medium">Escalated</span>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {incident.description && (
            <section className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-5">
              <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-2">Description</h2>
              <p className="text-slate-300 whitespace-pre-wrap">{incident.description}</p>
            </section>
          )}

          <section className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-5">
            <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">Update status & assignment</h2>
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  onBlur={handleStatusChange}
                  disabled={updating}
                  className="rounded-lg bg-slate-700 border border-slate-600 text-slate-200 px-3 py-2 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Team</label>
                <select
                  value={newTeamId}
                  onChange={(e) => setNewTeamId(e.target.value)}
                  onBlur={handleTeamChange}
                  disabled={updating}
                  className="rounded-lg bg-slate-700 border border-slate-600 text-slate-200 px-3 py-2 text-sm min-w-[180px]"
                >
                  <option value="">— Unassigned —</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <IncidentTimeline
            timeline={timeline}
            onAdd={handleAddTimeline}
            note={timelineNote}
            setNote={setTimelineNote}
            adding={addingTimeline}
          />
        </div>

        <div className="space-y-6">
          <section className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-5">
            <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-3">Details</h2>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-slate-500">Assigned team</dt><dd className="text-slate-200">{incident.assigned_team_name || '—'}</dd></div>
              <div><dt className="text-slate-500">SLA</dt><dd><SlaTimer slaDeadline={incident.sla_deadline} reportedAt={incident.reported_at} status={incident.status} /></dd></div>
              {incident.war_room_channel_id && <div><dt className="text-slate-500">War room</dt><dd className="text-slate-200">Slack channel linked</dd></div>}
              <div><dt className="text-slate-500">Acknowledged</dt><dd className="text-slate-200 font-mono">{incident.acknowledged_at ? new Date(incident.acknowledged_at).toLocaleString() : '—'}</dd></div>
              <div><dt className="text-slate-500">Resolved</dt><dd className="text-slate-200 font-mono">{incident.resolved_at ? new Date(incident.resolved_at).toLocaleString() : '—'}</dd></div>
              <div><dt className="text-slate-500">Closed</dt><dd className="text-slate-200 font-mono">{incident.closed_at ? new Date(incident.closed_at).toLocaleString() : '—'}</dd></div>
            </dl>
          </section>

          <RCAForm incidentId={id} initialRca={rca} onSaved={onRcaSaved} />
        </div>
      </div>
    </div>
  );
}
