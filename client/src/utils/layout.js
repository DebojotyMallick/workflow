/**
 * Layered top-to-bottom auto-layout (no external dependency).
 * Back-edges (retry/rejection loops) are ignored for ranking so cycles can't hang it.
 * Returns { [nodeId]: {x, y} }.
 */
export function computeLayout(nodes, edges, { xGap = 300, yGap = 170 } = {}) {
  const ids = nodes.map((n) => n.id);
  const known = new Set(ids);
  const valid = edges.filter((e) => known.has(e.source) && known.has(e.target) && e.source !== e.target);
  const out = new Map(ids.map((i) => [i, []]));
  valid.forEach((e) => out.get(e.source).push(e.target));

  // 1) DFS to detect back-edges
  const state = new Map();
  const back = new Set();
  const dfs = (u) => {
    state.set(u, 1);
    for (const v of out.get(u)) {
      if (state.get(v) === 1) back.add(`${u}>${v}`);
      else if (!state.get(v)) dfs(v);
    }
    state.set(u, 2);
  };
  const incomingIds = new Set(valid.map((e) => e.target));
  const roots = ids.filter((i) => !incomingIds.has(i));
  roots.forEach((r) => !state.get(r) && dfs(r));
  ids.forEach((i) => !state.get(i) && dfs(i));
  const forward = valid.filter((e) => !back.has(`${e.source}>${e.target}`));

  // 2) longest-path ranking over the remaining DAG
  const level = new Map(ids.map((i) => [i, 0]));
  for (let pass = 0; pass < ids.length; pass++) {
    let changed = false;
    for (const e of forward) {
      if (level.get(e.target) < level.get(e.source) + 1) {
        level.set(e.target, level.get(e.source) + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // 3) order each row (Yes branches left of No branches) and assign coordinates
  const rows = new Map();
  ids.forEach((i) => {
    const l = level.get(i);
    if (!rows.has(l)) rows.set(l, []);
    rows.get(l).push(i);
  });
  const incoming = new Map(ids.map((i) => [i, []]));
  forward.forEach((e) => incoming.get(e.target).push(e));
  const pos = {};
  for (const l of [...rows.keys()].sort((a, b) => a - b)) {
    const row = rows.get(l);
    const key = (id) => {
      const ps = incoming.get(id).filter((e) => pos[e.source]);
      if (!ps.length) return 0;
      const sum = ps.reduce((s, e) => s + pos[e.source].x + (e.branch === 'yes' ? -1 : e.branch === 'no' ? 1 : 0), 0);
      return sum / ps.length;
    };
    row.sort((a, b) => key(a) - key(b));
    row.forEach((id, idx) => {
      pos[id] = { x: Math.round((idx - (row.length - 1) / 2) * xGap), y: l * yGap };
    });
  }
  return pos;
}

export function layoutWorkflow(wf, opts) {
  const pos = computeLayout(wf.nodes, wf.edges, opts);
  return { ...wf, nodes: wf.nodes.map((n) => ({ ...n, position: pos[n.id] || { x: 0, y: 0 } })) };
}
