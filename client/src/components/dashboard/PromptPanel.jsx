import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';

const EXAMPLES = [
  'Create an employee onboarding process where HR collects documents, IT allocates a laptop, the manager schedules induction, and the employee completes mandatory training.',
  'Leave request: employee submits, system checks balance, manager approves or rejects, HR updates the calendar.',
  'Vendor invoice approval: finance matches the PO, invoices over $10,000 need director approval, then payment is scheduled.',
];

export default function PromptPanel({ onGenerate, busy, error }) {
  const [prompt, setPrompt] = useState('');
  const submit = () => prompt.trim().length >= 5 && !busy && onGenerate(prompt.trim());
  return (
    <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 to-slate-900/60 p-5 shadow-lg shadow-indigo-950/30">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><Sparkles size={18} className="text-indigo-300" /> Describe your process</h2>
      <p className="mb-3 text-sm text-slate-400">Write it in plain English. FlowCraft turns it into an editable visual workflow.</p>
      <textarea
        className="field min-h-28 resize-y"
        placeholder="e.g. Create an employee onboarding process where HR collects documents, IT allocates a laptop..."
        value={prompt}
        maxLength={2000}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') submit(); }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={submit} disabled={busy || prompt.trim().length < 5}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {busy ? 'Generating...' : 'Generate workflow'}
        </button>
        <span className="text-xs text-slate-500">Ctrl/Cmd + Enter</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button key={ex} onClick={() => setPrompt(ex)} className="max-w-xs truncate rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:border-indigo-400 hover:text-indigo-200" title={ex}>
            {ex}
          </button>
        ))}
      </div>
      {error && <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
    </section>
  );
}
