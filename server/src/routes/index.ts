import { Router } from 'express';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { supabaseAdmin } from '../services/supabase.service.js';
import { advisoriesRouter } from './advisories.routes.js';
import { assistantRouter } from './assistant.routes.js';
import { plansRouter } from './plans.routes.js';
import { plotsRouter } from './plots.routes.js';
import { profileRouter } from './profile.routes.js';

export const apiRouter = Router();

// Public health probe
apiRouter.get('/health', async (_req, res) => {
  let dbHealthy = true;
  try {
    const { error } = await supabaseAdmin
      .from('profiles')
      .select('id', { count: 'exact', head: true });
    if (error) dbHealthy = false;
  } catch {
    dbHealthy = false;
  }

  res.status(dbHealthy ? 200 : 503).json({
    data: {
      status: dbHealthy ? 'ok' : 'degraded',
      service: 'agripulse-ai-server',
      model: env.GEMINI_MODEL,
      dbConnected: dbHealthy,
      timestamp: new Date().toISOString(),
    },
  });
});

// Authenticated routes
apiRouter.use(requireAuth);
apiRouter.use(profileRouter);
apiRouter.use(plotsRouter);
apiRouter.use(advisoriesRouter);
apiRouter.use(plansRouter);
apiRouter.use(assistantRouter);

