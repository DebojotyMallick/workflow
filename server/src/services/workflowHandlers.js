import { generateWithGemini, modifyWithGemini, isGeminiConfigured, isStrict, pingGemini } from './gemini.js';
import { mockGenerate, mockModify } from './mockWorkflows.js';
import { normalizeWorkflow } from '../utils/validator.js';

/** Try Gemini; on missing key or any failure fall back to the mock unless strict mode is enabled. */
async function respond(primary, fallback) {
  if (!isGeminiConfigured()) {
    if (isStrict()) {
      return { status: 503, body: { error: 'GEMINI_API_KEY is not set on the server (strict mode is on).' } };
    }
    const r = fallback();
    return {
      status: 200,
      body: { workflow: r.workflow, source: 'mock', warnings: ['Gemini API key not configured - showing a demo result.', ...r.warnings] },
    };
  }
  try {
    const r = await primary();
    return { status: 200, body: { workflow: r.workflow, source: 'gemini', warnings: r.warnings } };
  } catch (err) {
    console.error('[gemini]', err.message);
    if (isStrict()) {
      return { status: 502, body: { error: `Gemini request failed: ${err.message.slice(0, 200)}` } };
    }
    const r = fallback();
    return {
      status: 200,
      body: {
        workflow: r.workflow,
        source: 'mock',
        warnings: [`Gemini unavailable (${err.message.slice(0, 100)}) - showing a demo result.`, ...r.warnings],
      },
    };
  }
}

export async function handleHealth(deep = false) {
  const out = { status: 'ok', geminiConfigured: isGeminiConfigured(), strict: isStrict() };
  if (out.geminiConfigured && deep) {
    try {
      await pingGemini();
      out.geminiReachable = true;
    } catch (e) {
      out.geminiReachable = false;
      out.geminiError = e.message.slice(0, 160);
    }
  }
  return { status: 200, body: out };
}

export async function handleGenerate(rawBody) {
  const prompt = typeof rawBody?.prompt === 'string' ? rawBody.prompt.trim() : '';
  if (prompt.length < 5 || prompt.length > 2000) {
    return { status: 400, body: { error: 'Prompt must be between 5 and 2000 characters.' } };
  }
  return respond(() => generateWithGemini(prompt), () => mockGenerate(prompt));
}

export async function handleModify(rawBody) {
  const instruction = typeof rawBody?.instruction === 'string' ? rawBody.instruction.trim() : '';
  const raw = rawBody?.workflow;
  if (!raw || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) {
    return { status: 400, body: { error: 'A workflow with nodes and edges is required.' } };
  }
  if (raw.nodes.length > 60) {
    return { status: 400, body: { error: 'Workflow is too large (max 60 nodes).' } };
  }
  if (instruction.length < 3 || instruction.length > 1000) {
    return { status: 400, body: { error: 'Instruction must be between 3 and 1000 characters.' } };
  }
  const workflow = normalizeWorkflow(raw);
  return respond(() => modifyWithGemini(workflow, instruction), () => mockModify(workflow, instruction));
}
