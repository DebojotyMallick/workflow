import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { validateWorkflow } from '../src/utils/validator.js';

process.env.GEMINI_API_KEY = ''; // force demo mode

let server, base;
test.before(async () => {
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

const post = (path, body) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('health reports gemini not configured', async () => {
  const data = await (await fetch(`${base}/api/health`)).json();
  assert.equal(data.status, 'ok');
  assert.equal(data.geminiConfigured, false);
});

test('generate falls back to a valid mock workflow', async () => {
  const res = await post('/api/workflows/generate', { prompt: 'Create an employee onboarding process' });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.source, 'mock');
  assert.equal(validateWorkflow(data.workflow).valid, true);
});

test('generate rejects short prompts', async () => {
  assert.equal((await post('/api/workflows/generate', { prompt: 'hi' })).status, 400);
});

test('modify validates input and returns a changed workflow', async () => {
  const gen = await (await post('/api/workflows/generate', { prompt: 'leave request process' })).json();
  assert.equal((await post('/api/workflows/modify', { workflow: {}, instruction: 'add step' })).status, 400);
  const data = await (await post('/api/workflows/modify', { workflow: gen.workflow, instruction: 'Add a legal review' })).json();
  assert.equal(data.workflow.nodes.length, gen.workflow.nodes.length + 1);
});

test('malformed JSON body returns 400', async () => {
  const res = await fetch(`${base}/api/workflows/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
});

test('strict mode returns 503 instead of a mock when no key is set', async () => {
  process.env.GEMINI_STRICT = 'true';
  try {
    const res = await post('/api/workflows/generate', { prompt: 'Create an onboarding process' });
    assert.equal(res.status, 503);
  } finally {
    delete process.env.GEMINI_STRICT;
  }
});
