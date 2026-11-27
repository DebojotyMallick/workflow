import { Copy, Download, Trash2 } from 'lucide-react';
import { NODE_TYPES } from '../../constants/nodeTypes';

export default function WorkflowCard({ workflow, onOpen, onDuplicate, onExport, onDelete }) {
  const counts = workflow.nodes.reduce((m, n) => ({ ...m, [n.type]: (m[n.type] || 0) + 1 }), {});
  const btn = 'rounded-md p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200';
  return (
    <div className="group flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-indigo-500/50">
      <button onClick={onOpen} className="text-left">
        <h3 className="truncate font-semibold text-white group-hover:text-indigo-200">{workflow.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-500">{workflow.description || 'No description'}</p>
      </button>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {Object.entries(counts).map(([t, c]) => (
          <span key={t} className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${NODE_TYPES[t]?.badge || 'bg-slate-700 text-slate-300'}`}>
            {c} {NODE_TYPES[t]?.label || t}
          </span>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
        <span className="text-xs text-slate-600">Updated {new Date(workflow.updatedAt).toLocaleString()}</span>
        <div className="flex">
          <button className={btn} onClick={onDuplicate} title="Duplicate"><Copy size={15} /></button>
          <button className={btn} onClick={onExport} title="Export JSON"><Download size={15} /></button>
          <button className={`${btn} hover:!text-rose-400`} onClick={onDelete} title="Delete"><Trash2 size={15} /></button>
        </div>
      </div>
    </div>
  );
}
