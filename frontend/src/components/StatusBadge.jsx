const colors = {
  Open: 'bg-slate-500/20 text-slate-400 border-slate-500/40',
  Investigating: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
  Mitigating: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
  Resolved: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
  Closed: 'bg-slate-600/20 text-slate-500 border-slate-600/40',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${colors[status] || 'bg-slate-500/20 text-slate-400'}`}>
      {status}
    </span>
  );
}
