import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { allowedOrigins, env } from './config/env.js';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';
import { apiRouter } from './routes/index.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, 'CORS_DENIED', `CORS origin denied: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use('/api/v1', globalRateLimiter, apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  console.log(
    `[AgriPulse AI Server] Listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
  );
});

const shutdown = () => {
  console.log('[AgriPulse AI Server] Shutting down gracefully...');
  server.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
