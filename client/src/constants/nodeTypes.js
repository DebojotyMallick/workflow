import { LogIn, ShieldCheck, Bell, GitBranch, Zap, Flag } from 'lucide-react';

// Single source of truth for node appearance + behaviour.
// WorkflowNode.jsx renders ANY type from this map - adding a 7th type = adding one entry here
// (and its key to the validator's NODE_TYPES list).
export const NODE_TYPES = {
  input: {
    label: 'Input', icon: LogIn, hex: '#38bdf8', accent: 'border-sky-400', badge: 'bg-sky-500/15 text-sky-300',
    branches: false, hasSource: true, defaultLabel: 'Collect Input', description: 'Starts the process or collects data.',
  },
  approval: {
    label: 'Approval', icon: ShieldCheck, hex: '#a78bfa', accent: 'border-violet-400', badge: 'bg-violet-500/15 text-violet-300',
    branches: true, hasSource: true, defaultLabel: 'Approval Needed', description: 'A person approves or rejects.',
  },
  notification: {
    label: 'Notification', icon: Bell, hex: '#fbbf24', accent: 'border-amber-400', badge: 'bg-amber-500/15 text-amber-300',
    branches: false, hasSource: true, defaultLabel: 'Send Notification', description: 'Sends an email or message.',
  },
  decision: {
    label: 'Decision', icon: GitBranch, hex: '#f472b6', accent: 'border-pink-400', badge: 'bg-pink-500/15 text-pink-300',
    branches: true, hasSource: true, defaultLabel: 'Condition Met?', description: 'Yes / No branching condition.',
  },
  action: {
    label: 'Action', icon: Zap, hex: '#34d399', accent: 'border-emerald-400', badge: 'bg-emerald-500/15 text-emerald-300',
    branches: false, hasSource: true, defaultLabel: 'Perform Action', description: 'Work performed by a team or system.',
  },
  end: {
    label: 'End', icon: Flag, hex: '#94a3b8', accent: 'border-slate-400', badge: 'bg-slate-500/20 text-slate-300',
    branches: false, hasSource: false, defaultLabel: 'Finish', description: 'Terminates the process.',
  },
};
export const NODE_TYPE_KEYS = Object.keys(NODE_TYPES);
