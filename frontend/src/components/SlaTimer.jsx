import { useState, useEffect } from 'react';

/**
 * Displays SLA countdown (time left) or breach (time since breach).
 * For resolved/closed incidents, shows "Met" or "Breached" without live tick.
 */
export default function SlaTimer({ slaDeadline, reportedAt, status }) {
  const [now, setNow] = useState(() => new Date());
  const resolved = status === 'Resolved' || status === 'Closed';

  useEffect(() => {
    if (resolved || !slaDeadline) return;
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, [slaDeadline, resolved]);

  if (!slaDeadline) return <span className="text-slate-500 text-sm">—</span>;

  const deadline = new Date(slaDeadline);
  const diffMs = deadline.getTime() - now.getTime();
  const diffMins = Math.floor(Math.abs(diffMs) / 60000);
  const breached = diffMs < 0;

  if (resolved) {
    return breached
      ? <span className="text-red-400 text-sm font-medium" title="SLA was breached before resolution">Breached</span>
      : <span className="text-emerald-400 text-sm">Met</span>;
  }

  if (breached) {
    return (
      <span className="text-red-400 text-sm font-medium tabular-nums" title={deadline.toISOString()}>
        Breach {diffMins}m ago
      </span>
    );
  }

  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  const label = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <span className="text-amber-400 text-sm tabular-nums" title={deadline.toISOString()}>
      {label} left
    </span>
  );
}
