// Workflow JSON  <->  React Flow nodes/edges. Workflow JSON is the source of truth.
import { NODE_TYPES } from '../constants/nodeTypes';
import { layoutWorkflow } from './layout';
import { newId } from './workflowFactory';

const COLORS = { yes: '#34d399', no: '#fb7185', none: '#64748b' };
export const branchLabel = (b) => (b === 'yes' ? 'Yes' : b === 'no' ? 'No' : '');
const isBranching = (type) => Boolean(NODE_TYPES[type]?.branches);

export function styleEdge(edge) {
  const color = COLORS[edge.data?.branch] || COLORS.none;
  return {
    ...edge,
    type: 'smoothstep',
    markerEnd: { type: 'arrowclosed', color },
    style: { stroke: color, strokeWidth: 1.8 },
    labelStyle: { fill: '#e2e8f0', fontWeight: 600, fontSize: 12 },
    labelBgStyle: { fill: '#0f172a' },
    labelBgPadding: [6, 3],
    labelBgBorderRadius: 6,
  };
}

export function toFlowNodes(wf) {
  return wf.nodes.map((n) => ({
    id: n.id,
    type: 'workflow',
    position: n.position || { x: 0, y: 0 },
    data: { type: n.type, label: n.label, description: n.description || '', assignee: n.assignee || '' },
  }));
}

export function toFlowEdges(wf) {
  const types = new Map(wf.nodes.map((n) => [n.id, n.type]));
  return wf.edges.map((e) =>
    styleEdge({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.branch && isBranching(types.get(e.source)) ? e.branch : undefined,
      label: e.label || branchLabel(e.branch),
      data: { branch: e.branch || null },
    })
  );
}

/** meta = { id, name, description, version, createdAt, updatedAt } */
export function fromFlow(meta, nodes, edges) {
  return {
    ...meta,
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.data.type,
      label: n.data.label,
      description: n.data.description || '',
      assignee: n.data.assignee || '',
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: typeof e.label === 'string' ? e.label : '',
      branch: e.data?.branch || null,
    })),
  };
}

/** Re-point each edge's sourceHandle after node types changed. typeMap: Map<nodeId, type> */
export function reconcileEdges(edges, typeMap) {
  return edges.map((e) =>
    styleEdge({ ...e, sourceHandle: isBranching(typeMap.get(e.source)) ? e.data?.branch || undefined : undefined })
  );
}

export function patchEdge(edge, patch, typeMap) {
  const data = { ...edge.data };
  let { label, sourceHandle } = edge;
  if ('branch' in patch) {
    data.branch = patch.branch || null;
    sourceHandle = isBranching(typeMap.get(edge.source)) ? data.branch || undefined : undefined;
    if (!('label' in patch)) label = branchLabel(data.branch);
  }
  if ('label' in patch) label = patch.label;
  return styleEdge({ ...edge, label, sourceHandle, data });
}

export function makeConnectionEdge(params, typeMap) {
  const branching = isBranching(typeMap.get(params.source));
  const handle = params.sourceHandle === 'yes' || params.sourceHandle === 'no' ? params.sourceHandle : null;
  const branch = branching ? handle : null;
  return styleEdge({
    id: newId('e'),
    source: params.source,
    target: params.target,
    sourceHandle: branching ? params.sourceHandle || undefined : undefined,
    label: branchLabel(branch),
    data: { branch },
  });
}

/**
 * Merge an AI-returned workflow into the current one. If the set of node ids is unchanged we keep the
 * user's positions; otherwise the whole graph is re-laid-out so new nodes never overlap.
 */
export function mergeAiResult(current, incoming) {
  const pos = new Map(current.nodes.map((n) => [n.id, n.position]));
  const sameSet = incoming.nodes.length === current.nodes.length && incoming.nodes.every((n) => pos.has(n.id));
  const laid = layoutWorkflow(incoming);
  return {
    ...incoming,
    id: current.id,
    createdAt: current.createdAt,
    nodes: laid.nodes.map((n) => (sameSet ? { ...n, position: pos.get(n.id) } : n)),
  };
}
