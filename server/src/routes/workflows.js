import { Router } from 'express';
import { handleGenerate, handleModify } from '../services/workflowHandlers.js';

const router = Router();

router.post('/generate', async (req, res, next) => {
  try {
    const { status, body } = await handleGenerate(req.body);
    res.status(status).json(body);
  } catch (e) { next(e); }
});

router.post('/modify', async (req, res, next) => {
  try {
    const { status, body } = await handleModify(req.body);
    res.status(status).json(body);
  } catch (e) { next(e); }
});

export default router;
