import { useState } from 'react';
import { Loader2, Sparkles, Undo2 } from 'lucide-react';

const SUGGESTIONS = [
  'Add a background check after document collection',
  'Add a rejection path with a notification',
  'Add a final review by the department head',
];

export default function AiPanel({ busy, canUndo, onSubmit, onUndo }) {
  const [text, setText] = useState('');
  const send = async () => {
    if (text.trim().length < 3 || busy) return;
    await onSubmit(text.trim());
    setText('');
  };
  return (
    <div className="space-y-3 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={15} className="text-indigo-300" /> Modify with AI</h3>
      <p className="text-xs text-slate-500">Describe a change. Existing steps keep their identity; the diagram updates in place.</p>
      <textarea className="field min-h-24" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Add a background check after document collection" />
      <button onClick={send} disabled={busy || text.trim().length < 3}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold hover:bg-indigo-400 disabled:opacity-50">
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} {busy ? 'Updating...' : 'Apply change'}
      </button>
      {canUndo && (
        <button onClick={onUndo} className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800">
          <Undo2 size={14} /> Undo last AI change
        </button>
      )}
      <div className="flex flex-col gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => setText(s)} className="rounded-lg border border-slate-800 px-2.5 py-1.5 text-left text-xs text-slate-400 hover:border-indigo-400 hover:text-indigo-200">{s}</button>
        ))}
      </div>
    </div>
  );
}
