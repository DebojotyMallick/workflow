import { NODE_TYPES } from '../../constants/nodeTypes';

export default function NodeTypeLegend() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {Object.entries(NODE_TYPES).map(([key, cfg]) => {
        const Icon = cfg.icon;
        return (
          <div key={key} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
            <span className={`mb-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${cfg.badge}`}>
              <Icon size={13} /> {cfg.label}
            </span>
            <p className="text-xs text-slate-500">{cfg.description}</p>
          </div>
        );
      })}
    </div>
  );
}
