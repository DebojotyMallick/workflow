import { handleModify } from '../../server/src/services/workflowHandlers.js';
import { createVercelHandler, readJsonBody } from '../_utils.mjs';

export default createVercelHandler('POST', async (req) => {
  const body = await readJsonBody(req);
  return handleModify(body);
});
