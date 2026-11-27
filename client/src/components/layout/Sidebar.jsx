import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Workflow, Sparkles } from 'lucide-react';

export default function Sidebar({ status }) {
  const failing = status.geminiConfigured && status.geminiReachable === false;
  const label = status.loading ? 'Checking Gemini...' : !status.online ? 'Backend offline'
    : failing ? 'Gemini key set but failing' : status.geminiConfigured ? 'Gemini connected' : 'No API key (demo mode)';
  const dot = status.loading ? 'bg-slate-500' : !status.online || failing ? 'bg-rose-500' : status.geminiConfigured ? 'bg-emerald-400' : 'bg-amber-400';
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950/80 p-4 md:flex">
      <div className="mb-8 flex items-center gap-2 px-2">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500">
          <Workflow size={20} />
        </div>
        <div>
          <p className="text-sm font-bold leading-tight">FlowCraft AI</p>
          <p className="text-[11px] text-slate-500">Workflow Generator</p>
        </div>
      </div>
      <nav className="space-y-1">
        <NavLink to="/" end className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-indigo-500/15 text-indigo-300' : 'text-slate-400 hover:bg-slate-900'}`}>
          <LayoutDashboard size={16} /> Dashboard
        </NavLink>
      </nav>
      <div className="mt-auto space-y-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
          <div className="mb-1 flex items-center gap-1.5 font-medium text-slate-200"><Sparkles size={13} /> AI engine</div>
          <div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${dot}`} />{label}</div>
          {failing && <p className="mt-2 break-words text-[11px] text-rose-300">{status.geminiError}</p>}
        </div>
        <p className="px-2 text-[11px] text-slate-600">Workflows are stored in this browser (LocalStorage).</p>
      </div>
    </aside>
  );
}
