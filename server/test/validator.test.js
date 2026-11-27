import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeWorkflow, validateWorkflow } from '../src/utils/validator.js';
import { MOCKS, mockGenerate, mockModify } from '../src/services/mockWorkflows.js';
import { parseJson } from '../src/services/gemini.js';

test('every mock workflow is valid', () => {
  for (const [name, make] of Object.entries(MOCKS)) {
    const { errors } = validateWorkflow(make());
    assert.deepEqual(errors, [], `${name}: ${errors.join(', ')}`);
  }
});

test('generic mock from unknown prompt is valid', () => {
  const { workflow } = mockGenerate('Collect the form, review it, and then archive the record');
  assert.equal(validateWorkflow(workflow).valid, true);
});

test('mockModify adds a valid step', () => {
  const base = MOCKS.leave();
  const { workflow } = mockModify(base, 'Add a background check');
  assert.equal(workflow.nodes.length, base.nodes.length + 1);
  assert.equal(validateWorkflow(workflow).valid, true);
});

test('decision without Yes/No is rejected', () => {
  const wf = normalizeWorkflow({
    nodes: [{ id: 'a', type: 'input' }, { id: 'b', type: 'decision' }, { id: 'c', type: 'end' }],
    edges: [{ source: 'a', target: 'b' }, { source: 'b', target: 'c' }],
  });
  assert.ok(validateWorkflow(wf).errors.some((e) => /Decision/.test(e)));
});

test('unknown edge targets, self loops and end outputs are caught', () => {
  const wf = normalizeWorkflow({
    nodes: [{ id: 'a', type: 'input' }, { id: 'z', type: 'end' }],
    edges: [{ id: 'e1', source: 'a', target: 'ghost' }, { id: 'e2', source: 'a', target: 'a' }, { id: 'e3', source: 'z', target: 'a' }],
  });
  const text = validateWorkflow(wf).errors.join('|');
  assert.match(text, /unknown target/);
  assert.match(text, /itself/);
  assert.match(text, /End node/);
});

test('normalize maps type aliases and label-based branches', () => {
  const wf = normalizeWorkflow({
    nodes: [{ id: 'a', type: 'Start' }, { id: 'b', type: 'condition' }],
    edges: [{ source: 'a', target: 'b', label: 'Yes' }],
  });
  assert.equal(wf.nodes[0].type, 'input');
  assert.equal(wf.nodes[1].type, 'decision');
  assert.equal(wf.edges[0].branch, 'yes');
});

test('parseJson tolerates markdown fences and chatter', () => {
  assert.deepEqual(parseJson('Here:\n```json\n{"a":1}\n```'), { a: 1 });
  assert.throws(() => parseJson('no json here'));
});
