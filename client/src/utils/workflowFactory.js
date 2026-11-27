import { NODE_TYPES } from '../constants/nodeTypes';
import { normalizeWorkflow } from './validator';
import { layoutWorkflow } from './layout';

export const newId = (prefix = 'id') =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;

export function createBlankWorkflow(name = 'Untitled Workflow') {
  const now = new Date().toISOString();
  return layoutWorkflow({
    id: newId('wf'), name, description: '', version: 1, createdAt: now, updatedAt: now,
    nodes: [
      { id: 'n1', type: 'input', label: 'Start', description: '', assignee: '' },
      { id: 'n2', type: 'end', label: 'Finish', description: '', assignee: '' },
    ],
    edges: [{ id: 'e1', source: 'n1', target: 'n2', label: '', branch: null }],
  });
}

/** Normalize + make sure every node has a position. `fresh` assigns a brand-new id (imports, AI results). */
export function finalizeWorkflow(raw, { fresh = false } = {}) {
  const wf = normalizeWorkflow(raw);
  const now = new Date().toISOString();
  const result = { ...wf, id: fresh || !raw?.id ? newId('wf') : wf.id, updatedAt: now };
  if (fresh) result.createdAt = now;
  return result.nodes.some((n) => !n.position) ? layoutWorkflow(result) : result;
}

export function createFlowNode(type, position) {
  const cfg = NODE_TYPES[type];
  return {
    id: newId('n'),
    type: 'workflow', // React Flow node component key (see WorkflowCanvas)
    position,
    data: { type, label: cfg.defaultLabel, description: '', assignee: '' },
  };
}
