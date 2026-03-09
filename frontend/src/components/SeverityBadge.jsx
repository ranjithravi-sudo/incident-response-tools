const colors = {
  P0: 'bg-rose-600/30 text-rose-300 border-rose-500/50',
  P1: 'bg-red-500/20 text-red-400 border-red-500/40',
  P2: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
  P3: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
  P4: 'bg-blue-500/20 text-blue-400 border-blue-500/40',
};

export default function SeverityBadge({ severity }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium border ${colors[severity] || 'bg-slate-500/20 text-slate-400'}`}>
      {severity}
    </span>
  );
}
