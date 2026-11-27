import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import healthHandler from '../../api/health.mjs';
import generateHandler from '../../api/workflows/generate.mjs';
import modifyHandler from '../../api/workflows/modify.mjs';

process.env.GEMINI_API_KEY = '';

const ROUTES = {
  '/api/health': healthHandler,
  '/api/workflows/generate': generateHandler,
  '/api/workflows/modify': modifyHandler,
};

let server, base;
test.before(async () => {
  server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const handler = ROUTES[pathname];
    if (!handler) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    handler(req, res);
  }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test('vercel health endpoint returns ok', async () => {
  const res = await fetch(`${base}/api/health`);
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.status, 'ok');
  assert.equal(data.geminiConfigured, false);
});

test('vercel generate and modify endpoints handle valid and invalid requests', async () => {
  const badMethod = await fetch(`${base}/api/workflows/generate`);
  assert.equal(badMethod.status, 405);

  const badJson = await fetch(`${base}/api/workflows/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid',
  });
  assert.equal(badJson.status, 400);

  const genRes = await fetch(`${base}/api/workflows/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Create an employee onboarding process' }),
  });
  const gen = await genRes.json();
  assert.equal(genRes.status, 200);
  assert.equal(gen.source, 'mock');

  const modRes = await fetch(`${base}/api/workflows/modify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workflow: gen.workflow, instruction: 'Add a security review' }),
  });
  const mod = await modRes.json();
  assert.equal(modRes.status, 200);
  assert.equal(mod.workflow.nodes.length, gen.workflow.nodes.length + 1);
});

test('vercel handler works when req.body is already parsed by platform', async () => {
  let status = 0;
  let payload = '';
  const fakeReq = {
    method: 'POST',
    url: '/api/workflows/generate',
    body: { prompt: 'Leave request approval flow' },
  };
  const fakeRes = {
    setHeader() {},
    set statusCode(code) { status = code; },
    end(txt) { payload = txt; },
  };
  await generateHandler(fakeReq, fakeRes);
  assert.equal(status, 200);
  assert.equal(JSON.parse(payload).source, 'mock');
});
