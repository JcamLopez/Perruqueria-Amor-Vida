import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { duracionEnSegundos } from './duracion.js';

export interface CargaSesion {
  usuarioId: number;
}

const ALGORITMO = 'HS256';

export function firmarToken(usuarioId: number): string {
  return jwt.sign({ sub: String(usuarioId) }, env.JWT_SECRET, {
    algorithm: ALGORITMO,
    expiresIn: duracionEnSegundos(env.JWT_EXPIRES_IN),
  });
}

// Único punto del backend con try/catch: jsonwebtoken lanza excepciones ante firma o expiración inválidas.
// Devuelve null para que el middleware de autenticación responda 401 de forma uniforme.
export function verificarToken(token: string): CargaSesion | null {
  try {
    const carga = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITMO] });
    if (typeof carga === 'string' || typeof carga.sub !== 'string') {
      return null;
    }
    const usuarioId = Number(carga.sub);
    return Number.isInteger(usuarioId) && usuarioId > 0 ? { usuarioId } : null;
  } catch {
    return null;
  }
}
