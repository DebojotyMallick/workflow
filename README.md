# FlowCraft AI – Dynamic Workflow Generator

Describe a business process in plain English → get an editable, validated, simulatable visual workflow.

**Stack:** React 18 + Vite · JavaScript · Tailwind CSS v4 · React Flow (`@xyflow/react`) · Node.js + Express · Gemini API · LocalStorage

---

## Quick start (Antigravity / any terminal)

Requires **Node.js 20+**.

```bash
# 1) from the project root
npm run install:all

# 2) connect Gemini: create a free key at https://aistudio.google.com/apikey
cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
#    edit server/.env  ->  GEMINI_API_KEY=your_key   (optionally GEMINI_STRICT=true)

# 3) run frontend + backend together
npm run dev
```

- Frontend: http://localhost:5173
- Backend:  http://localhost:5001 (health check: http://localhost:5001/api/health)

Run separately if you prefer: `npm run dev:server` and `npm run dev:client`.

### Try it
Paste: *"Create an employee onboarding process where HR collects documents, IT allocates a laptop, the manager schedules induction, and the employee completes mandatory training."*

---

## Using Gemini

1. Get a key at https://aistudio.google.com/apikey and put it in `server/.env` as `GEMINI_API_KEY=...` (the key stays on the server and is never sent to the browser).
2. Start the app. The sidebar runs a live check: **green "Gemini connected"** means the key works; **red** shows Gemini's error (bad key, quota, wrong model).
3. `GEMINI_STRICT=true` forces real Gemini only: if it is missing or fails you get an error message instead of a demo workflow. With `false` (default) the app falls back to mock workflows so the demo never breaks.
4. Model is set by `GEMINI_MODEL` (default `gemini-flash-lite-latest`).
5. Check manually: `curl "http://localhost:5001/api/health?deep=1"` should return `"geminiReachable": true`.

## Architecture

```
Browser (React)                                   Express server
 pages → components → hooks → services/api.js ──► routes → services/gemini.js → validator
        utils: validator, mapper, layout,   /api   (retry once)   │ fail / no key
        simulator, storage        (Vite proxy)                    └──► services/mockWorkflows.js
 LocalStorage = saved workflows                    GEMINI_API_KEY only in server/.env
```

- **Workflow JSON is the source of truth.** React Flow nodes/edges are derived by `utils/mapper.js`.
- **The AI returns no coordinates.** `utils/layout.js` computes a layered layout (cycle-safe, Yes branches left of No).
- **One generic node component** (`WorkflowNode.jsx`) renders all six types from `constants/nodeTypes.js`.
- **Server validates all AI output**, retries once with the validation errors, then falls back to mock data. Responses carry `source: "gemini" | "mock"` so the UI is honest about which was used.

## Workflow JSON schema

```json
{
  "id": "wf_ab12cd", "name": "Employee Onboarding", "description": "...", "version": 1,
  "createdAt": "ISO-8601", "updatedAt": "ISO-8601",
  "nodes": [
    { "id": "n1", "type": "input", "label": "Collect Documents", "description": "...", "assignee": "HR",
      "position": { "x": 0, "y": 0 } }
  ],
  "edges": [
    { "id": "e1", "source": "n1", "target": "n2", "label": "", "branch": null },
    { "id": "e2", "source": "n2", "target": "n3", "label": "Yes", "branch": "yes" }
  ]
}
```
Types: `input | approval | notification | decision | action | end`. `position` is optional (auto-layout fills it).

**Validation rules** (`validator.js`, same file on client and server): unique ids · valid types · ≥1 Input and ≥1 End · edges reference existing nodes, no self-loops · End has no outputs · Decision has exactly one Yes + one No · Approval has 1 output or a Yes/No pair · unreachable nodes → *warning*.

## API

| Method | Endpoint | Body | Response |
|---|---|---|---|
| GET | `/api/health[?deep=1]` | – | `{ status, geminiConfigured, strict, geminiReachable?, geminiError? }` |
| POST | `/api/workflows/generate` | `{ prompt }` | `{ workflow, source, warnings[] }` |
| POST | `/api/workflows/modify` | `{ workflow, instruction }` | `{ workflow, source, warnings[] }` |

## Folder structure

```
flowcraft-ai/
├── package.json                  root scripts (install:all, dev, test)
├── server/
│   ├── .env.example
│   ├── src/ index.js, app.js
│   │   ├── routes/workflows.js           validation + Gemini→mock fallback
│   │   ├── services/gemini.js            REST call, JSON parse, retry-on-invalid
│   │   ├── services/mockWorkflows.js     3 demo workflows + heuristics
│   │   └── utils/validator.js
│   └── test/ validator.test.js, api.test.js
└── client/
    ├── vite.config.js            Tailwind plugin + /api proxy
    └── src/
        ├── App.jsx, main.jsx, index.css
        ├── constants/nodeTypes.js
        ├── pages/ DashboardPage.jsx, EditorPage.jsx
        ├── components/layout/    AppShell, Sidebar
        ├── components/dashboard/ StatCard, PromptPanel, WorkflowCard, NodeTypeLegend
        ├── components/workflow/  WorkflowNode, WorkflowCanvas, Toolbar, Inspector, AiPanel, SimulationPanel
        ├── hooks/ useWorkflows.js, useServerStatus.js
        ├── services/api.js
        └── utils/ validator, layout, mapper, simulator, storage, files, workflowFactory + __tests__/
```

## Phases → where the code lives

| Phase | Feature | Main files |
|---|---|---|
| 1 | Setup + dashboard | `pages/DashboardPage`, `components/dashboard/*`, `layout/*` |
| 2 | React Flow + JSON→nodes | `WorkflowCanvas`, `WorkflowNode`, `utils/mapper`, `utils/layout` |
| 3 | Editing (add/edit/delete/connect) | `EditorPage`, `Toolbar`, `Inspector` |
| 4 | Gemini integration | `server/services/gemini`, `routes/workflows`, `services/api` |
| 5 | AI modify + undo | `AiPanel`, `mergeAiResult` in `mapper`, `/modify` route |
| 6 | Simulation, persistence, tests | `SimulationPanel`, `utils/simulator`, `utils/storage`, `__tests__`, `server/test` |

## Testing

```bash
npm test                  # server (node:test) + client (vitest)
npm test --prefix server  # 13 tests: validator, mocks, API fallback, bad input
npm test --prefix client  # validator, layout, mapper round-trip, AI merge, simulator
```

**Manual checklist**
1. No key set: generate onboarding → blue "demo workflow" banner, diagram renders, Yes/No branches visible.
2. Add each of the 6 node types; rename one; change its type (Decision↔Action) and confirm edges adjust.
3. Drag from a Decision's green/red handle to a node → edge labelled Yes/No. Select the edge, change the branch.
4. Delete a node with the Delete key → connected edges vanish. Validation panel updates.
5. Make a Decision with only one output → "1 issue" badge appears; Save still works but warns.
6. Export JSON → go to dashboard → Import it → identical diagram. Import garbage JSON → readable error.
7. AI tab: "Add a background check" → new node, then "Undo last AI change".
8. Simulate: Start → Step; at a Decision choose No (loop) → Yes; also try Auto-play.
9. Save, refresh page, reopen from dashboard → positions and edits persist. Duplicate and delete from the dashboard.
10. Stop the server → Generate shows "Cannot reach the backend…". Put a wrong key in `.env` → falls back to demo with a warning.
11. Add a real key → generate; banner says "generated by Gemini".

## Known limitations & risks

- **LocalStorage** is per-browser, ~5 MB, no sync or multi-user. Replace `utils/storage.js` with an API + DB for production.
- **LLM output is untrusted.** It is normalized and validated server-side; on failure you get a mock. Model quality varies, so edit afterwards.
- **No authentication or rate limiting** on the Express API. Add both before exposing it publicly, because each call spends Gemini quota.
- **AI modify re-layouts** when nodes are added/removed (to avoid overlaps); positions are kept only when the node set is unchanged.
- **Simulation** is a single-user walkthrough: parallel branches are queued sequentially, loops stop after 60 steps.
- `validator.js` is duplicated in client and server (kept identical). For a monorepo, extract to a shared package.
- Model name is configurable via `GEMINI_MODEL`. If Google retires a model name, change it in `server/.env`.

## Troubleshooting
- **Port 5001 busy** → change `PORT` in `server/.env` and set `VITE_API_TARGET=http://localhost:<port>` when running the client.
- **Blank canvas / React Flow warnings** → make sure `@xyflow/react` (not the old `reactflow`) is installed; `npm run install:all` handles it.
- **"Demo mode" even with a key** → restart the server after editing `.env` (Node reads it at startup).
