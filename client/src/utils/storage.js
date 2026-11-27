// LocalStorage persistence (demo only - swap for a real API/DB in production).
const KEY = 'flowcraft.workflows.v1';

function readAll() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
function writeAll(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Could not save to localStorage', e);
    throw new Error('Browser storage is full or unavailable.');
  }
}

export const listWorkflows = () => readAll().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
export const getWorkflow = (id) => readAll().find((w) => w.id === id) || null;

export function saveWorkflow(wf) {
  const saved = { ...wf, updatedAt: new Date().toISOString() };
  const list = readAll();
  const i = list.findIndex((w) => w.id === saved.id);
  if (i >= 0) list[i] = saved;
  else list.push(saved);
  writeAll(list);
  return saved;
}
export const deleteWorkflow = (id) => writeAll(readAll().filter((w) => w.id !== id));
