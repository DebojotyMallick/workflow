import { Router } from 'express';
import { generateWithGemini, modifyWithGemini, isGeminiConfigured, isStrict } from '../services/gemini.js';
import { mockGenerate, mockModify } from '../services/mockWorkflows.js';
import { normalizeWorkflow } from '../utils/validator.js';

const router = Router();

// Try Gemini; on missing key or any failure fall back to the mock so the demo never breaks.
async function respond(res, primary, fallback) {
  if (!isGeminiConfigured()) {
    if (isStrict()) return res.status(503).json({ error: 'GEMINI_API_KEY is not set on the server (strict mode is on).' });
    const r = fallback();
    return res.json({ workflow: r.workflow, source: 'mock', warnings: ['Gemini API key not configured - showing a demo result.', ...r.warnings] });
  }
  try {
    const r = await primary();
    return res.json({ workflow: r.workflow, source: 'gemini', warnings: r.warnings });
  } catch (err) {
    console.error('[gemini]', err.message);
    if (isStrict()) return res.status(502).json({ error: `Gemini request failed: ${err.message.slice(0, 200)}` });
    const r = fallback();
    return res.json({ workflow: r.workflow, source: 'mock', warnings: [`Gemini unavailable (${err.message.slice(0, 100)}) - showing a demo result.`, ...r.warnings] });
  }
}

router.post('/generate', async (req, res, next) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (prompt.length < 5 || prompt.length > 2000)
      return res.status(400).json({ error: 'Prompt must be between 5 and 2000 characters.' });
    await respond(res, () => generateWithGemini(prompt), () => mockGenerate(prompt));
  } catch (e) { next(e); }
});

router.post('/modify', async (req, res, next) => {
  try {
    const instruction = typeof req.body?.instruction === 'string' ? req.body.instruction.trim() : '';
    const raw = req.body?.workflow;
    if (!raw || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges))
      return res.status(400).json({ error: 'A workflow with nodes and edges is required.' });
    if (raw.nodes.length > 60) return res.status(400).json({ error: 'Workflow is too large (max 60 nodes).' });
    if (instruction.length < 3 || instruction.length > 1000)
      return res.status(400).json({ error: 'Instruction must be between 3 and 1000 characters.' });
    const workflow = normalizeWorkflow(raw);
    await respond(res, () => modifyWithGemini(workflow, instruction), () => mockModify(workflow, instruction));
  } catch (e) { next(e); }
});

export default router;
