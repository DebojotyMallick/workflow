import { normalizeWorkflow } from '../utils/validator.js';

// nodes: [id, type, label, assignee, description?]   edges: [source, target, branch?]
const build = (name, description, nodes, edges) =>
  normalizeWorkflow({
    name,
    description,
    nodes: nodes.map(([id, type, label, assignee, desc]) => ({ id, type, label, assignee, description: desc || '' })),
    edges: edges.map(([source, target, branch], i) => ({
      id: `e${i + 1}`, source, target, branch: branch || null,
      label: branch ? (branch === 'yes' ? 'Yes' : 'No') : '',
    })),
  });

export const MOCKS = {
  onboarding: () =>
    build('Employee Onboarding', 'HR, IT, manager and employee onboarding process', [
      ['n1', 'input', 'Collect Documents', 'HR', 'Collect ID, tax and bank documents from the new hire'],
      ['n2', 'decision', 'Documents Complete?', 'HR'],
      ['n3', 'action', 'Allocate Laptop', 'IT', 'Provision and ship a laptop with accounts'],
      ['n4', 'action', 'Schedule Induction', 'Manager', 'Book the induction session and buddy meeting'],
      ['n5', 'action', 'Complete Mandatory Training', 'Employee', 'Security, compliance and policy courses'],
      ['n6', 'approval', 'Training Sign-off', 'Manager'],
      ['n7', 'notification', 'Send Welcome Confirmation', 'HR'],
      ['n8', 'end', 'Onboarding Complete', 'HR'],
    ], [['n1', 'n2'], ['n2', 'n3', 'yes'], ['n2', 'n1', 'no'], ['n3', 'n4'], ['n4', 'n5'], ['n5', 'n6'],
        ['n6', 'n7', 'yes'], ['n6', 'n5', 'no'], ['n7', 'n8']]),

  leave: () =>
    build('Leave Request', 'Employee leave request with balance check and manager approval', [
      ['n1', 'input', 'Submit Leave Request', 'Employee'],
      ['n2', 'decision', 'Enough Leave Balance?', 'System'],
      ['n3', 'approval', 'Manager Approval', 'Manager'],
      ['n4', 'action', 'Update Leave Calendar', 'HR'],
      ['n5', 'notification', 'Confirm Leave to Employee', 'HR'],
      ['n6', 'notification', 'Notify Rejection', 'HR'],
      ['n7', 'end', 'Leave Approved', 'HR'],
      ['n8', 'end', 'Request Closed', 'HR'],
    ], [['n1', 'n2'], ['n2', 'n3', 'yes'], ['n2', 'n6', 'no'], ['n3', 'n4', 'yes'], ['n3', 'n6', 'no'],
        ['n4', 'n5'], ['n5', 'n7'], ['n6', 'n8']]),

  invoice: () =>
    build('Invoice Approval', 'Vendor invoice matching and tiered approval', [
      ['n1', 'input', 'Submit Invoice', 'Vendor'],
      ['n2', 'action', 'Match with Purchase Order', 'Finance'],
      ['n3', 'decision', 'Amount Over $10,000?', 'Finance'],
      ['n4', 'approval', 'Finance Director Approval', 'Finance Director'],
      ['n5', 'action', 'Auto-Approve', 'System'],
      ['n6', 'action', 'Schedule Payment', 'Finance'],
      ['n7', 'notification', 'Notify Vendor of Rejection', 'Finance'],
      ['n8', 'notification', 'Send Payment Confirmation', 'Finance'],
      ['n9', 'end', 'Invoice Paid', 'Finance'],
      ['n10', 'end', 'Invoice Rejected', 'Finance'],
    ], [['n1', 'n2'], ['n2', 'n3'], ['n3', 'n4', 'yes'], ['n3', 'n5', 'no'], ['n4', 'n6', 'yes'],
        ['n4', 'n7', 'no'], ['n5', 'n6'], ['n6', 'n8'], ['n8', 'n9'], ['n7', 'n10']]),
};

function genericFromPrompt(prompt) {
  const parts = prompt
    .split(/[,;.]|\band\b|\bthen\b/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 3)
    .slice(0, 6);
  const steps = parts.length ? parts : ['Process the request'];
  const title = (s) => s.charAt(0).toUpperCase() + s.slice(1, 60);
  const nodes = [['n1', 'input', 'Start Process', 'Requester']];
  steps.forEach((s, i) => nodes.push([`n${i + 2}`, 'action', title(s), '']));
  const nIdx = steps.length + 2;
  nodes.push([`n${nIdx}`, 'notification', 'Notify Stakeholders', '']);
  nodes.push([`n${nIdx + 1}`, 'end', 'Process Complete', '']);
  const edges = [];
  for (let i = 1; i < nIdx + 1; i++) edges.push([`n${i}`, `n${i + 1}`]);
  return build('Custom Process', 'Demo workflow derived from your description (AI unavailable)', nodes, edges);
}

export function mockGenerate(prompt) {
  const p = prompt.toLowerCase();
  let wf;
  if (/onboard|new hire|joiner/.test(p)) wf = MOCKS.onboarding();
  else if (/leave|vacation|pto|time off/.test(p)) wf = MOCKS.leave();
  else if (/invoice|purchase|expense|procure|payment/.test(p)) wf = MOCKS.invoice();
  else wf = genericFromPrompt(prompt);
  return { workflow: wf, warnings: [] };
}

/** Heuristic demo edit: inserts one step (named after the instruction) before the first End node. */
export function mockModify(workflow, instruction) {
  const wf = normalizeWorkflow(workflow);
  const end = wf.nodes.find((n) => n.type === 'end');
  if (!end) return { workflow: wf, warnings: ['Demo mode could not modify this workflow.'] };
  let k = wf.nodes.length + 1;
  while (wf.nodes.some((n) => n.id === `n${k}`)) k++;
  const newId = `n${k}`;
  const clean = instruction.replace(/^(please\s+)?(add|insert|include)\s+(a|an|the)?\s*/i, '').trim();
  const label = (clean.charAt(0).toUpperCase() + clean.slice(1)).slice(0, 48) || 'New Step';
  wf.edges = wf.edges.map((e) => (e.target === end.id ? { ...e, target: newId } : e));
  wf.nodes.push({ id: newId, type: 'action', label, description: `Added from: "${instruction.slice(0, 120)}"`, assignee: '' });
  wf.edges.push({ id: `e${wf.edges.length + 1}_${k}`, source: newId, target: end.id, label: '', branch: null });
  return { workflow: wf, warnings: [] };
}
