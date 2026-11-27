// Shared workflow rules. A copy lives in client/src/utils/validator.js - keep them identical.
export const NODE_TYPES = ['input', 'approval', 'notification', 'decision', 'action', 'end'];

const ALIASES = {
  start: 'input', trigger: 'input', form: 'input',
  task: 'action', step: 'action', process: 'action',
  notify: 'notification', email: 'notification', alert: 'notification', message: 'notification',
  condition: 'decision', branch: 'decision', gateway: 'decision',
  review: 'approval', approve: 'approval',
  finish: 'end', stop: 'end', terminal: 'end',
};

function str(v, fallback = '') {
  if (v == null) return fallback;
  const s = String(v).trim();
  return s || fallback;
}
const validPos = (p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const makeId = () => `wf_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;

/** Coerce untrusted JSON (AI output / imported file) into the canonical shape. */
export function normalizeWorkflow(raw) {
  const w = raw && typeof raw === 'object' ? raw : {};
  const now = new Date().toISOString();

  const nodes = Array.isArray(w.nodes)
    ? w.nodes.map((n, i) => {
        const t = str(n?.type).toLowerCase();
        return {
          id: str(n?.id, `n${i + 1}`),
          type: ALIASES[t] || t,
          label: str(n?.label, 'Untitled step'),
          description: str(n?.description),
          assignee: str(n?.assignee),
          ...(validPos(n?.position) ? { position: { x: Number(n.position.x), y: Number(n.position.y) } } : {}),
        };
      })
    : [];

  const edges = Array.isArray(w.edges)
    ? w.edges.map((e, i) => {
        const label = str(e?.label);
        const b = str(e?.branch).toLowerCase();
        const branch = b === 'yes' || b === 'no' ? b : /^(yes|no)$/i.test(label) ? label.toLowerCase() : null;
        return {
          id: str(e?.id, `e${i + 1}`),
          source: str(e?.source),
          target: str(e?.target),
          label: label || (branch ? cap(branch) : ''),
          branch,
        };
      })
    : [];

  return {
    id: str(w.id, makeId()),
    name: str(w.name, 'Untitled Workflow'),
    description: str(w.description),
    version: Number(w.version) || 1,
    createdAt: str(w.createdAt, now),
    updatedAt: str(w.updatedAt, now),
    nodes,
    edges,
  };
}

/** Returns { valid, errors[], warnings[] }. Errors are structural; warnings are advisory. */
export function validateWorkflow(wf) {
  const errors = [];
  const warnings = [];
  if (!wf || !Array.isArray(wf.nodes) || !Array.isArray(wf.edges)) {
    return { valid: false, errors: ['Workflow must contain "nodes" and "edges" arrays.'], warnings };
  }

  const ids = new Set();
  for (const n of wf.nodes) {
    if (!n.id) errors.push('A node is missing an id.');
    else if (ids.has(n.id)) errors.push(`Duplicate node id "${n.id}".`);
    ids.add(n.id);
    if (!NODE_TYPES.includes(n.type)) errors.push(`Node "${n.id}" has invalid type "${n.type}".`);
  }

  const edgeIds = new Set();
  const out = new Map();
  for (const e of wf.edges) {
    if (edgeIds.has(e.id)) errors.push(`Duplicate edge id "${e.id}".`);
    edgeIds.add(e.id);
    if (!ids.has(e.source)) errors.push(`Edge "${e.id}" has unknown source "${e.source}".`);
    if (!ids.has(e.target)) errors.push(`Edge "${e.id}" has unknown target "${e.target}".`);
    if (e.source === e.target) errors.push(`Edge "${e.id}" connects a step to itself.`);
    if (!out.has(e.source)) out.set(e.source, []);
    out.get(e.source).push(e);
  }

  if (!wf.nodes.some((n) => n.type === 'input')) errors.push('Workflow needs at least one Input node.');
  if (!wf.nodes.some((n) => n.type === 'end')) errors.push('Workflow needs at least one End node.');

  for (const n of wf.nodes) {
    const outs = out.get(n.id) || [];
    const yes = outs.filter((e) => e.branch === 'yes').length;
    const no = outs.filter((e) => e.branch === 'no').length;
    const name = n.label || n.id;
    if (n.type === 'end') {
      if (outs.length) errors.push(`End node "${name}" cannot have outgoing connections.`);
      continue;
    }
    if (n.type === 'decision') {
      if (outs.length !== 2 || yes !== 1 || no !== 1)
        errors.push(`Decision "${name}" needs exactly one Yes and one No branch.`);
    } else if (n.type === 'approval') {
      if (outs.length > 1 && !(outs.length === 2 && yes === 1 && no === 1))
        errors.push(`Approval "${name}" must have one Yes and one No branch when it has two outputs.`);
    } else if (outs.some((e) => e.branch)) {
      warnings.push(`"${name}" has Yes/No branches but is not a Decision or Approval.`);
    }
    if (outs.length === 0) warnings.push(`"${name}" has no outgoing connection.`);
  }

  // reachability from input nodes
  const seen = new Set();
  const stack = wf.nodes.filter((n) => n.type === 'input').map((n) => n.id);
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    (out.get(id) || []).forEach((e) => stack.push(e.target));
  }
  for (const n of wf.nodes) if (!seen.has(n.id)) warnings.push(`"${n.label || n.id}" is not reachable from any Input node.`);

  return { valid: errors.length === 0, errors, warnings };
}
