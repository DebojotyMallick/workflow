import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ReactFlowProvider, useEdgesState, useNodesState, useReactFlow } from '@xyflow/react';
import { Bot, Play, SlidersHorizontal } from 'lucide-react';
import WorkflowCanvas from '../components/workflow/WorkflowCanvas.jsx';
import Toolbar from '../components/workflow/Toolbar.jsx';
import Inspector from '../components/workflow/Inspector.jsx';
import AiPanel from '../components/workflow/AiPanel.jsx';
import SimulationPanel from '../components/workflow/SimulationPanel.jsx';
import { api, friendlyError } from '../services/api';
import { getWorkflow, saveWorkflow } from '../utils/storage';
import { validateWorkflow } from '../utils/validator';
import { layoutWorkflow } from '../utils/layout';
import { createFlowNode, finalizeWorkflow } from '../utils/workflowFactory';
import { downloadJson, slugify } from '../utils/files';
import { advance, startSimulation } from '../utils/simulator';
import { fromFlow, makeConnectionEdge, mergeAiResult, patchEdge, reconcileEdges, toFlowEdges, toFlowNodes } from '../utils/mapper';

const TABS = [
  { id: 'inspect', label: 'Edit', icon: SlidersHorizontal },
  { id: 'ai', label: 'AI', icon: Bot },
  { id: 'sim', label: 'Simulate', icon: Play },
];
const TONE = { success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40', warning: 'bg-amber-500/15 text-amber-200 border-amber-500/40', error: 'bg-rose-500/15 text-rose-300 border-rose-500/40' };

export default function EditorPage() {
  const { id } = useParams();
  const stored = useMemo(() => getWorkflow(id), [id]);
  if (!stored) {
    return (
      <div className="grid h-full place-items-center text-center">
        <div>
          <p className="mb-3 text-lg">Workflow not found.</p>
          <Link to="/" className="text-indigo-300 underline">Back to dashboard</Link>
        </div>
      </div>
    );
  }
  return (
    <ReactFlowProvider>
      <Editor key={id} initial={stored} />
    </ReactFlowProvider>
  );
}

function Editor({ initial }) {
  const location = useLocation();
  const { fitView } = useReactFlow();

  const [meta, setMeta] = useState(() => { const { nodes, edges, ...m } = initial; return m; });
  const [initNodes] = useState(() => toFlowNodes(initial));
  const [initEdges] = useState(() => toFlowEdges(initial));
  const [nodes, setNodes, onNodesChange] = useNodesState(initNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initEdges);

  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState('inspect');
  const [notice, setNotice] = useState(location.state?.notice || null);
  const [aiBusy, setAiBusy] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState(null);
  const [sim, setSim] = useState(null);
  const [auto, setAuto] = useState(false);

  const workflow = useMemo(() => fromFlow(meta, nodes, edges), [meta, nodes, edges]);
  const validation = useMemo(() => validateWorkflow(workflow), [workflow]);
  const typeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n.data.type])), [nodes]);
  const selectedNode = nodes.find((n) => n.selected) || null;
  const selectedEdge = !selectedNode ? edges.find((e) => e.selected) || null : null;

  const flash = useCallback((tone, text) => setNotice({ tone, text }), []);
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  // warn before closing the tab with unsaved work
  useEffect(() => {
    const handler = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  // ---- React Flow change handlers (mark dirty only for real edits, not selection/measurement) ----
  const handleNodesChange = useCallback((changes) => {
    onNodesChange(changes);
    if (changes.some((c) => c.type === 'remove' || c.type === 'add' || (c.type === 'position' && c.dragging === false))) setDirty(true);
  }, [onNodesChange]);
  const handleEdgesChange = useCallback((changes) => {
    onEdgesChange(changes);
    if (changes.some((c) => c.type === 'remove' || c.type === 'add')) setDirty(true);
  }, [onEdgesChange]);

  const onConnect = useCallback((params) => {
    if (params.source === params.target) return flash('warning', 'A step cannot connect to itself.');
    setEdges((es) => {
      const dup = es.some((e) => e.source === params.source && e.target === params.target && (e.sourceHandle ?? null) === (params.sourceHandle ?? null));
      return dup ? es : [...es, makeConnectionEdge(params, typeMap)];
    });
    setDirty(true);
  }, [setEdges, typeMap, flash]);

  // ---- editing actions ----
  const addNode = useCallback((type) => {
    const anchor = selectedNode?.position;
    const maxY = nodes.length ? Math.max(...nodes.map((n) => n.position.y)) : -170;
    const position = anchor ? { x: anchor.x + 40, y: anchor.y + 170 } : { x: 0, y: maxY + 170 };
    const node = { ...createFlowNode(type, position), selected: true };
    setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), node]);
    setDirty(true);
    setTab('inspect');
  }, [nodes, selectedNode, setNodes]);

  const updateNode = useCallback((nodeId, patch) => {
    setNodes((ns) => ns.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n)));
    if (patch.type) {
      const types = new Map(typeMap).set(nodeId, patch.type);
      setEdges((es) => reconcileEdges(patch.type === 'end' ? es.filter((e) => e.source !== nodeId) : es, types));
    }
    setDirty(true);
  }, [setNodes, setEdges, typeMap]);

  const updateEdge = useCallback((edgeId, patch) => {
    setEdges((es) => es.map((e) => (e.id === edgeId ? patchEdge(e, patch, typeMap) : e)));
    setDirty(true);
  }, [setEdges, typeMap]);

  const deleteSelected = useCallback(() => {
    const gone = new Set(nodes.filter((n) => n.selected).map((n) => n.id));
    setNodes((ns) => ns.filter((n) => !gone.has(n.id)));
    setEdges((es) => es.filter((e) => !e.selected && !gone.has(e.source) && !gone.has(e.target)));
    setDirty(true);
  }, [nodes, setNodes, setEdges]);

  const refit = () => setTimeout(() => fitView({ duration: 400, padding: 0.25 }), 60);

  const autoLayout = useCallback(() => {
    const pos = new Map(layoutWorkflow(workflow).nodes.map((n) => [n.id, n.position]));
    setNodes((ns) => ns.map((n) => ({ ...n, position: pos.get(n.id) || n.position })));
    setDirty(true);
    refit();
  }, [workflow, setNodes]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- persistence ----
  const save = useCallback(() => {
    try {
      const saved = saveWorkflow(workflow);
      setMeta((m) => ({ ...m, updatedAt: saved.updatedAt }));
      setDirty(false);
      flash(validation.errors.length ? 'warning' : 'success', validation.errors.length ? 'Saved, but the workflow has validation issues.' : 'Workflow saved.');
    } catch (e) {
      flash('error', e.message);
    }
  }, [workflow, validation, flash]);

  const exportJson = () => downloadJson(`${slugify(meta.name)}.json`, workflow);

  // ---- AI modification ----
  const applyWorkflow = useCallback((wf) => {
    setNodes(toFlowNodes(wf));
    setEdges(toFlowEdges(wf));
    setSim(null);
    setAuto(false);
    setDirty(true);
    refit();
  }, [setNodes, setEdges]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAi = useCallback(async (instruction) => {
    setAiBusy(true);
    try {
      const res = await api.modify(workflow, instruction);
      const merged = mergeAiResult(workflow, finalizeWorkflow(res.workflow));
      setUndoSnapshot(workflow);
      applyWorkflow(merged);
      flash(res.source === 'gemini' ? 'success' : 'warning', res.source === 'gemini' ? 'Workflow updated by Gemini.' : res.warnings?.[0] || 'Demo change applied.');
    } catch (e) {
      flash('error', friendlyError(e));
    } finally {
      setAiBusy(false);
    }
  }, [workflow, applyWorkflow, flash]);

  const undoAi = () => { if (undoSnapshot) { applyWorkflow(undoSnapshot); setUndoSnapshot(null); flash('success', 'AI change undone.'); } };

  // ---- simulation ----
  const stepSim = () => setSim((s) => advance(s, workflow));
  useEffect(() => {
    if (!auto || !sim || sim.done || sim.waiting) { if (auto && sim?.done) setAuto(false); return undefined; }
    const t = setTimeout(() => setSim((s) => advance(s, workflow)), 900);
    return () => clearTimeout(t);
  }, [auto, sim, workflow]);

  const displayNodes = useMemo(() => {
    if (!sim) return nodes;
    return nodes.map((n) => {
      const status = sim.waiting === n.id ? 'waiting' : sim.active === n.id && !sim.done ? 'active' : sim.completed.includes(n.id) ? 'completed' : null;
      return status ? { ...n, data: { ...n.data, status } } : n;
    });
  }, [nodes, sim]);

  const waitingNode = sim?.waiting ? workflow.nodes.find((n) => n.id === sim.waiting) : null;

  return (
    <div className="flex h-full flex-col">
      <Toolbar
        name={meta.name}
        onNameChange={(name) => { setMeta((m) => ({ ...m, name })); setDirty(true); }}
        dirty={dirty}
        validation={validation}
        canDelete={Boolean(selectedNode || selectedEdge)}
        onAdd={addNode}
        onDelete={deleteSelected}
        onAutoLayout={autoLayout}
        onSave={save}
        onExport={exportJson}
      />
      {notice && (
        <div className={`mx-4 mt-3 flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${TONE[notice.tone] || TONE.success}`}>
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} className="ml-4 text-xs opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <WorkflowCanvas nodes={displayNodes} edges={edges} onNodesChange={handleNodesChange} onEdgesChange={handleEdgesChange} onConnect={onConnect} />
        </div>
        <aside className="flex w-80 shrink-0 flex-col border-l border-slate-800 bg-slate-950">
          <div className="flex border-b border-slate-800">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)}
                className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-medium ${tab === id ? 'border-b-2 border-indigo-400 text-indigo-300' : 'text-slate-500 hover:text-slate-300'}`}>
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            {tab === 'inspect' && (
              <Inspector node={selectedNode} edge={selectedEdge} nodes={nodes} validation={validation}
                onNodeChange={updateNode} onEdgeChange={updateEdge} onDelete={deleteSelected} />
            )}
            {tab === 'ai' && <AiPanel busy={aiBusy} canUndo={Boolean(undoSnapshot)} onSubmit={handleAi} onUndo={undoAi} />}
            {tab === 'sim' && (
              <SimulationPanel sim={sim} auto={auto} waitingNode={waitingNode}
                onStart={() => setSim(startSimulation(workflow))}
                onStep={stepSim}
                onChoose={(c) => setSim((s) => advance(s, workflow, c))}
                onReset={() => { setSim(null); setAuto(false); }}
                onToggleAuto={() => setAuto((a) => !a)} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
