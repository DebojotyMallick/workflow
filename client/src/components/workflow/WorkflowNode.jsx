import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { NODE_TYPES } from '../../constants/nodeTypes';

const STATUS = {
  active: 'ring-2 ring-amber-400 animate-pulse',
  waiting: 'ring-2 ring-fuchsia-400 animate-pulse',
  completed: 'ring-2 ring-emerald-400',
};

// ONE generic component renders every node type, driven by NODE_TYPES config. No per-type JSX.
function WorkflowNode({ data, selected }) {
  const cfg = NODE_TYPES[data.type] || NODE_TYPES.action;
  const Icon = cfg.icon;
  return (
    <div
      className={`relative w-60 rounded-xl border border-slate-700 border-l-4 ${cfg.accent} bg-slate-900 px-3 py-2.5 shadow-lg transition
        ${selected ? 'outline outline-2 outline-indigo-400' : ''} ${STATUS[data.status] || ''}`}
    >
      <Handle type="target" position={Position.Top} className="!h-2.5 !w-2.5 !bg-slate-300" />
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cfg.badge}`}>
          <Icon size={11} /> {cfg.label}
        </span>
        {data.assignee && <span className="truncate text-[10px] text-slate-500">{data.assignee}</span>}
      </div>
      <p className="text-sm font-semibold leading-snug text-white">{data.label}</p>
      {data.description && <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{data.description}</p>}

      {cfg.branches ? (
        <>
          <Handle type="source" id="yes" position={Position.Bottom} style={{ left: '28%' }} className="!h-2.5 !w-2.5 !bg-emerald-400" />
          <Handle type="source" id="no" position={Position.Bottom} style={{ left: '72%' }} className="!h-2.5 !w-2.5 !bg-rose-400" />
          <span className="pointer-events-none absolute -bottom-5 left-[28%] -translate-x-1/2 text-[10px] font-semibold text-emerald-400">
            {data.type === 'approval' ? 'Approve' : 'Yes'}
          </span>
          <span className="pointer-events-none absolute -bottom-5 left-[72%] -translate-x-1/2 text-[10px] font-semibold text-rose-400">
            {data.type === 'approval' ? 'Reject' : 'No'}
          </span>
        </>
      ) : (
        cfg.hasSource && <Handle type="source" position={Position.Bottom} className="!h-2.5 !w-2.5 !bg-slate-300" />
      )}
    </div>
  );
}
export default memo(WorkflowNode);
