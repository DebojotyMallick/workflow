export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur">
      <div className="mb-3 flex items-center justify-between text-slate-400">
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
        <Icon size={16} />
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
