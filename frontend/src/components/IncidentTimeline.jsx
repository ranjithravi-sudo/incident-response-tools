import { useState } from 'react';

const eventIcons = {
  created: '🆕',
  status_change: '🔄',
  escalation: '⬆️',
  note: '📝',
};

export default function IncidentTimeline({ timeline, onAdd, note, setNote, adding }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <section className="rounded-xl bg-slate-800/50 border border-slate-700/50 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Timeline</h2>
        <span className="text-slate-500">{expanded ? '▼' : '▶'}</span>
      </button>
      {expanded && (
        <>
          <div className="px-5 pb-4">
            <form onSubmit={onAdd} className="flex gap-2">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add timeline note..."
                className="flex-1 rounded-lg bg-slate-700 border border-slate-600 text-slate-100 px-3 py-2 text-sm placeholder-slate-500 focus:ring-1 focus:ring-amber-500/50"
              />
              <button
                type="submit"
                disabled={adding || !note.trim()}
                className="px-3 py-2 rounded-lg bg-amber-500/20 text-amber-400 text-sm font-medium hover:bg-amber-500/30 disabled:opacity-50"
              >
                {adding ? '...' : 'Add'}
              </button>
            </form>
          </div>
          <ul className="border-t border-slate-700/50 divide-y divide-slate-700/30 max-h-80 overflow-y-auto">
            {timeline.length === 0 ? (
              <li className="px-5 py-4 text-slate-500 text-sm">No timeline events yet.</li>
            ) : (
              [...timeline].reverse().map((event) => (
                <li key={event.id} className="px-5 py-3 flex gap-3">
                  <span className="text-lg flex-shrink-0" title={event.event_type}>
                    {eventIcons[event.event_type] || '•'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-200 text-sm">{event.description || event.event_type}</p>
                    <p className="text-slate-500 text-xs font-mono mt-0.5">
                      {new Date(event.created_at).toLocaleString()}
                      {event.created_by && ` · ${event.created_by}`}
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </>
      )}
    </section>
  );
}
