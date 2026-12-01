import type { CorsOptions } from 'cors';
import { env } from './env.js';

export const opcionesCors: CorsOptions = {
  origin: env.CORS_ORIGIN,
  credentials: true,
};
