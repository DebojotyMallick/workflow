import { describe, it, expect } from 'vitest';
import { validateWorkflow, normalizeWorkflow } from '../validator';
import { computeLayout, layoutWorkflow } from '../layout';
import { startSimulation, advance } from '../simulator';
import { toFlowNodes, toFlowEdges, fromFlow, patchEdge, mergeAiResult } from '../mapper';

const sample = () =>
  normalizeWorkflow({
    id: 'wf1', name: 'Sample',
    nodes: [
      { id: 'a', type: 'input', label: 'Start' },
      { id: 'b', type: 'decision', label: 'OK?' },
      { id: 'c', type: 'action', label: 'Do it' },
      { id: 'd', type: 'end', label: 'Done' },
    ],
    edges: [
      { id: 'e1', source: 'a', target: 'b' },
      { id: 'e2', source: 'b', target: 'c', branch: 'yes' },
      { id: 'e3', source: 'b', target: 'a', branch: 'no' }, // retry loop
      { id: 'e4', source: 'c', target: 'd' },
    ],
  });

describe('validator', () => {
  it('accepts a good workflow', () => expect(validateWorkflow(sample()).valid).toBe(true));
  it('rejects a workflow with no end node', () => {
    const wf = sample(); wf.nodes = wf.nodes.filter((n) => n.type !== 'end'); wf.edges = wf.edges.filter((e) => e.target !== 'd');
    expect(validateWorkflow(wf).errors.join()).toMatch(/End node/);
  });
  it('flags unreachable nodes as warnings, not errors', () => {
    const wf = sample(); wf.nodes.push({ id: 'x', type: 'action', label: 'Island' });
    const r = validateWorkflow(wf);
    expect(r.valid).toBe(true);
    expect(r.warnings.join()).toMatch(/not reachable/);
  });
});

describe('layout', () => {
  it('places children below parents and Yes left of No', () => {
    const wf = normalizeWorkflow({
      nodes: [{ id: 'a', type: 'input' }, { id: 'b', type: 'decision' }, { id: 'c', type: 'end' }, { id: 'd', type: 'end' }],
      edges: [{ source: 'a', target: 'b' }, { source: 'b', target: 'd', branch: 'no' }, { source: 'b', target: 'c', branch: 'yes' }],
    });
    const pos = computeLayout(wf.nodes, wf.edges);
    expect(pos.b.y).toBeGreaterThan(pos.a.y);
    expect(pos.c.y).toBeGreaterThan(pos.b.y);
    expect(pos.c.x).toBeLessThan(pos.d.x);
  });
  it('handles cycles without hanging', () => {
    const pos = computeLayout(sample().nodes, sample().edges);
    expect(Object.keys(pos)).toHaveLength(4);
  });
  it('layoutWorkflow adds a position to every node', () =>
    expect(layoutWorkflow(sample()).nodes.every((n) => n.position)).toBe(true));
});

describe('mapper', () => {
  it('round-trips JSON -> React Flow -> JSON', () => {
    const wf = layoutWorkflow(sample());
    const { nodes, edges, ...meta } = wf;
    const back = fromFlow(meta, toFlowNodes(wf), toFlowEdges(wf));
    expect(back.nodes.map((n) => n.id)).toEqual(wf.nodes.map((n) => n.id));
    expect(back.edges.map((e) => [e.source, e.target, e.branch])).toEqual(wf.edges.map((e) => [e.source, e.target, e.branch]));
  });
  it('maps decision branches to Yes/No source handles', () => {
    const edges = toFlowEdges(layoutWorkflow(sample()));
    expect(edges.find((e) => e.id === 'e2').sourceHandle).toBe('yes');
    expect(edges.find((e) => e.id === 'e1').sourceHandle).toBeUndefined();
  });
  it('patchEdge updates branch and handle', () => {
    const wf = layoutWorkflow(sample());
    const edge = toFlowEdges(wf).find((e) => e.id === 'e2');
    const types = new Map(wf.nodes.map((n) => [n.id, n.type]));
    const next = patchEdge(edge, { branch: 'no' }, types);
    expect(next.sourceHandle).toBe('no');
    expect(next.label).toBe('No');
  });
  it('mergeAiResult keeps positions when ids are unchanged, relayouts otherwise', () => {
    const cur = layoutWorkflow(sample());
    cur.nodes[0].position = { x: 999, y: 999 };
    expect(mergeAiResult(cur, { ...cur, nodes: cur.nodes.map((n) => ({ ...n, label: n.label + '!' })) }).nodes[0].position).toEqual({ x: 999, y: 999 });
    const more = { ...cur, nodes: [...cur.nodes, { id: 'z', type: 'action', label: 'New' }] };
    expect(mergeAiResult(cur, more).nodes[0].position).not.toEqual({ x: 999, y: 999 });
  });
});

describe('simulator', () => {
  it('follows the Yes branch to the end', () => {
    const wf = sample();
    let s = startSimulation(wf);
    s = advance(s, wf); // a
    s = advance(s, wf); // b -> waiting
    expect(s.waiting).toBe('b');
    s = advance(s, wf, 'yes');
    s = advance(s, wf); // c
    s = advance(s, wf); // d
    expect(s.done).toBe(true);
    expect(s.completed).toEqual(expect.arrayContaining(['a', 'b', 'c', 'd']));
  });
  it('does not advance a pending decision without a choice', () => {
    const wf = sample();
    let s = advance(advance(startSimulation(wf), wf), wf);
    expect(advance(s, wf)).toBe(s);
  });
  it('stops infinite No-loops at the step limit', () => {
    const wf = sample();
    let s = startSimulation(wf);
    for (let i = 0; i < 400 && !s.done; i++) s = advance(s, wf, s.waiting ? 'no' : null);
    expect(s.done).toBe(true);
    expect(s.log.at(-1).text).toMatch(/step limit/);
  });
  it('reports a missing Input node', () => {
    expect(startSimulation({ nodes: [], edges: [] }).done).toBe(true);
  });
});
