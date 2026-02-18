import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env';
import { requireAuth } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { boardsRouter } from './routes/boards.routes';
import { storageRouter } from './routes/storage.routes';

export const app = express();

app.disable('x-powered-by');
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.FRONTEND_ORIGIN_LIST.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Not allowed by CORS.'));
    },
    credentials: false
  })
);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/healthz', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use(requireAuth);
app.use(boardsRouter);
app.use(storageRouter);

app.use(notFoundHandler);
app.use(errorHandler);
