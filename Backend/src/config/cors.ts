import type { CorsOptions } from 'cors';
import { env } from './env.js';

export const opcionesCors: CorsOptions = {
  origin: env.FRONTEND_URL,
  credentials: true,
};
