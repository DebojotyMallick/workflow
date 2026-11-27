import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';

const KIND_COLOR = { info: 'text-slate-400', success: 'text-emerald-400', decision: 'text-fuchsia-300', approval: 'text-violet-300', notification: 'text-amber-300', action: 'text-emerald-300', input: 'text-sky-300' };

export default function SimulationPanel({ sim, auto, waitingNode, onStart, onStep, onChoose, onReset, onToggleAuto }) {
  const btn = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-800 disabled:opacity-40';
  const isApproval = waitingNode?.type === 'approval';
  return (
    <div className="space-y-3 p-4">
      <h3 className="text-sm font-semibold">Execution simulation</h3>
      <p className="text-xs text-slate-500">Walk through the workflow step by step. At decisions and approvals you choose the outcome.</p>
      {!sim ? (
        <button onClick={onStart} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"><Play size={15} /> Start simulation</button>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={onStep} disabled={sim.done || !!sim.waiting}><StepForward size={14} /> Step</button>
          <button className={btn} onClick={onToggleAuto} disabled={sim.done || !!sim.waiting}>{auto ? <Pause size={14} /> : <Play size={14} />} {auto ? 'Pause' : 'Auto-play'}</button>
          <button className={btn} onClick={onReset}><RotateCcw size={14} /> Reset</button>
        </div>
      )}
      {sim?.waiting && waitingNode && (
        <div className="rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/10 p-3">
          <p className="mb-2 text-sm font-medium">{waitingNode.label}</p>
          <div className="flex gap-2">
            <button onClick={() => onChoose('yes')} className="flex-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-slate-950">{isApproval ? 'Approve' : 'Yes'}</button>
            <button onClick={() => onChoose('no')} className="flex-1 rounded-lg bg-rose-500 px-3 py-1.5 text-sm font-semibold">{isApproval ? 'Reject' : 'No'}</button>
          </div>
        </div>
      )}
      {sim && (
        <ol className="max-h-80 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
          {sim.log.map((l, i) => <li key={i} className={KIND_COLOR[l.kind] || 'text-slate-300'}>{i + 1}. {l.text}</li>)}
          {sim.done && <li className="pt-1 font-semibold text-emerald-400">✔ Simulation complete</li>}
        </ol>
      )}
    </div>
  );
}
