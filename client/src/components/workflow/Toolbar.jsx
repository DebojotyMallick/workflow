import { ArrowLeft, Download, LayoutGrid, Save, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NODE_TYPES } from '../../constants/nodeTypes';

export default function Toolbar({ name, onNameChange, dirty, validation, canDelete, onAdd, onDelete, onAutoLayout, onSave, onExport }) {
  const btn = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40';
  const errs = validation.errors.length;
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
      <Link to="/" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800" title="Back to dashboard"><ArrowLeft size={18} /></Link>
      <input className="field max-w-xs !py-1.5 font-semibold" value={name} onChange={(e) => onNameChange(e.target.value)} aria-label="Workflow name" />
      {dirty && <span className="text-xs text-amber-400">● Unsaved</span>}
      <span className={`inline-flex items-center gap-1 text-xs ${errs ? 'text-rose-400' : 'text-emerald-400'}`}>
        {errs ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
        {errs ? `${errs} issue${errs > 1 ? 's' : ''}` : 'Valid'}
      </span>

      <div className="mx-2 flex flex-wrap items-center gap-1.5 border-l border-slate-800 pl-3">
        <span className="text-[11px] uppercase tracking-wide text-slate-600">Add</span>
        {Object.entries(NODE_TYPES).map(([type, cfg]) => {
          const Icon = cfg.icon;
          return (
            <button key={type} onClick={() => onAdd(type)} title={`Add ${cfg.label} step`}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold hover:brightness-125 ${cfg.badge}`}>
              <Icon size={12} /> {cfg.label}
            </button>
          );
        })}
      </div>

      <div className="ml-auto flex flex-wrap gap-2">
        <button className={btn} onClick={onDelete} disabled={!canDelete}><Trash2 size={14} /> Delete</button>
        <button className={btn} onClick={onAutoLayout}><LayoutGrid size={14} /> Auto-layout</button>
        <button className={btn} onClick={onExport}><Download size={14} /> Export JSON</button>
        <button onClick={onSave} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400">
          <Save size={14} /> Save
        </button>
      </div>
    </header>
  );
}
