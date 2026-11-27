import express from 'express';
import cors from 'cors';
import workflowRoutes from './routes/workflows.js';
import { handleHealth } from './services/workflowHandlers.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json({ limit: '1mb' }));

  // GET /api/health?deep=1 also makes a tiny live call to Gemini to verify the key works.
  app.get('/api/health', async (req, res, next) => {
    try {
      const { status, body } = await handleHealth(req.query.deep === '1');
      res.status(status).json(body);
    } catch (e) { next(e); }
  });
  app.use('/api/workflows', workflowRoutes);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[error]', err.message);
    const bad = err.type === 'entity.parse.failed';
    res.status(bad ? 400 : 500).json({ error: bad ? 'Invalid JSON body' : 'Internal server error' });
  });
  return app;
}
