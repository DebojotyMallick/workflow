const MAX_BODY_BYTES = 1024 * 1024;

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req) {
  let preParsed;
  try {
    preParsed = req.body;
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { statusCode: 400 });
  }
  if (preParsed !== undefined) {
    if (typeof preParsed === 'string') {
      try {
        return JSON.parse(preParsed || '{}');
      } catch {
        throw Object.assign(new Error('Invalid JSON body'), { statusCode: 400 });
      }
    }
    return preParsed;
  }
  if (req.readableEnded) return {};
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      throw Object.assign(new Error('Request body too large'), { statusCode: 413 });
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { statusCode: 400 });
  }
}

export function createVercelHandler(method, fn) {
  return async function handler(req, res) {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== method) {
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }
    try {
      const { status, body } = await fn(req);
      sendJson(res, status, body);
    } catch (err) {
      if (err.statusCode) {
        sendJson(res, err.statusCode, { error: err.message });
        return;
      }
      console.error('[api-error]', err.message);
      sendJson(res, 500, { error: 'Internal server error' });
    }
  };
}
