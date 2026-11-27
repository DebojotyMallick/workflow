// Pure state machine for the execution simulation. Never touches React.
const MAX_STEPS = 60;
const VERB = { input: 'Collected', approval: 'Awaiting approval', notification: 'Sent', action: 'Executed', decision: 'Evaluating' };

export function startSimulation(workflow) {
  const starts = workflow.nodes.filter((n) => n.type === 'input').map((n) => n.id);
  return {
    queue: starts, completed: [], active: null, waiting: null, steps: 0,
    done: starts.length === 0,
    log: [{ kind: 'info', text: starts.length ? 'Simulation started.' : 'No Input node found - nothing to run.' }],
  };
}

/** Advance one step. When `state.waiting` is set, pass choice 'yes' | 'no' to continue. */
export function advance(state, workflow, choice = null) {
  if (!state || state.done) return state;
  const s = { ...state, queue: [...state.queue], completed: [...state.completed], log: [...state.log] };
  const byId = new Map(workflow.nodes.map((n) => [n.id, n]));
  const outs = (id) => workflow.edges.filter((e) => e.source === id);
  const finish = (text) => { s.done = true; s.waiting = null; s.log.push({ kind: 'success', text }); return s; };
  const enqueue = (edges) => edges.forEach((e) => { if (!s.queue.includes(e.target)) s.queue.push(e.target); });

  if (s.waiting) {
    if (choice !== 'yes' && choice !== 'no') return state;
    const node = byId.get(s.waiting);
    s.log.push({ kind: 'decision', text: `${node.label}: ${choice === 'yes' ? 'Yes' : 'No'}` });
    s.completed.push(s.waiting);
    s.waiting = null;
    enqueue(outs(node.id).filter((e) => e.branch === choice));
    return s.queue.length ? s : finish('Path ended (no connection for that branch).');
  }

  if (!s.queue.length) return finish('Workflow finished.');
  if (s.steps >= MAX_STEPS) return finish('Stopped: step limit reached (possible infinite loop).');
  s.steps += 1;

  const id = s.queue.shift();
  const node = byId.get(id);
  if (!node) return s;
  s.active = id;

  if (node.type === 'end') {
    s.completed.push(id);
    s.log.push({ kind: 'success', text: `Reached end: ${node.label}` });
    if (!s.queue.length) s.done = true;
    return s;
  }

  const next = outs(id);
  s.log.push({ kind: node.type, text: `${VERB[node.type] || 'Ran'}: ${node.label}${node.assignee ? ` (${node.assignee})` : ''}` });
  if (next.some((e) => e.branch === 'yes' || e.branch === 'no')) {
    s.waiting = id; // needs a human choice (decision / approval outcome)
    return s;
  }
  s.completed.push(id);
  enqueue(next);
  return s.queue.length ? s : finish('Workflow finished.');
}
