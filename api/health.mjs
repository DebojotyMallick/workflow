import { handleHealth } from '../server/src/services/workflowHandlers.js';
import { createVercelHandler } from './_utils.mjs';

export default createVercelHandler('GET', async (req) => {
  const deepParam =
    req.query?.deep ?? new URL(req.url || '/', 'http://localhost').searchParams.get('deep');
  return handleHealth(deepParam === '1');
});
