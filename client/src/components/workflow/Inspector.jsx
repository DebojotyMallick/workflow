import { Trash2 } from 'lucide-react';
import { NODE_TYPES } from '../../constants/nodeTypes';

const Label = ({ children }) => <label className="mb-1 mt-3 block text-xs font-medium text-slate-400">{children}</label>;

export default function Inspector({ node, edge, nodes, validation, onNodeChange, onEdgeChange, onDelete }) {
  const labelOf = (id) => nodes.find((n) => n.id === id)?.data.label || id;
  const sourceBranching = edge && NODE_TYPES[nodes.find((n) => n.id === edge.source)?.data.type]?.branches;

  return (
    <div className="space-y-1 p-4">
      {node && (
        <>
          <h3 className="text-sm font-semibold">Edit step</h3>
          <Label>Label</Label>
          <input className="field" value={node.data.label} onChange={(e) => onNodeChange(node.id, { label: e.target.value })} />
          <Label>Type</Label>
          <select className="field" value={node.data.type} onChange={(e) => onNodeChange(node.id, { type: e.target.value })}>
            {Object.entries(NODE_TYPES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
          </select>
          <Label>Assignee (team / role)</Label>
          <input className="field" value={node.data.assignee} onChange={(e) => onNodeChange(node.id, { assignee: e.target.value })} />
          <Label>Description</Label>
          <textarea className="field min-h-20" value={node.data.description} onChange={(e) => onNodeChange(node.id, { description: e.target.value })} />
          <button onClick={onDelete} className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10">
            <Trash2 size={13} /> Delete step
          </button>
        </>
      )}

      {!node && edge && (
        <>
          <h3 className="text-sm font-semibold">Edit connection</h3>
          <p className="text-xs text-slate-500">{labelOf(edge.source)} → {labelOf(edge.target)}</p>
          <Label>Branch</Label>
          <select className="field" value={edge.data?.branch || ''} disabled={!sourceBranching}
            onChange={(e) => onEdgeChange(edge.id, { branch: e.target.value || null })}>
            <option value="">None</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
          {!sourceBranching && <p className="mt-1 text-[11px] text-slate-600">Only Decision and Approval steps can branch.</p>}
          <Label>Label</Label>
          <input className="field" value={typeof edge.label === 'string' ? edge.label : ''} onChange={(e) => onEdgeChange(edge.id, { label: e.target.value })} />
          <button onClick={onDelete} className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10">
            <Trash2 size={13} /> Delete connection
          </button>
        </>
      )}

      {!node && !edge && (
        <p className="text-sm text-slate-500">
          Select a step or connection to edit it. Drag from a handle (bottom dot) to another step to connect.
          Press <kbd className="rounded bg-slate-800 px-1">Delete</kbd> to remove the selection.
        </p>
      )}

      <div className="mt-6 border-t border-slate-800 pt-3">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Validation</h4>
        {!validation.errors.length && !validation.warnings.length && <p className="text-xs text-emerald-400">No issues found.</p>}
        <ul className="space-y-1 text-xs">
          {validation.errors.map((m, i) => <li key={`e${i}`} className="text-rose-400">● {m}</li>)}
          {validation.warnings.map((m, i) => <li key={`w${i}`} className="text-amber-400">▲ {m}</li>)}
        </ul>
      </div>
    </div>
  );
}
