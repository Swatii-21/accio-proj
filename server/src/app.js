import express from 'express';
import cors from 'cors';
import routes from './routes.js';
import { errorHandler } from './middleware.js';
import { config } from './config.js';
export const app = express();
app.use(cors({ origin: config.origin }), express.json({ limit: '10kb' }));
app.use('/api', routes);
app.use(errorHandler);
