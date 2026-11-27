// All backend communication lives here. The browser only ever talks to /api (proxied to Express).
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON body */ }
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  health: (deep = false) => request(`/health${deep ? '?deep=1' : ''}`),
  generate: (prompt) => request('/workflows/generate', { method: 'POST', body: JSON.stringify({ prompt }) }),
  modify: (workflow, instruction) =>
    request('/workflows/modify', { method: 'POST', body: JSON.stringify({ workflow, instruction }) }),
};

export const friendlyError = (e) =>
  e instanceof TypeError ? 'Cannot reach the backend. Start it with "npm run dev:server".' : e.message;
