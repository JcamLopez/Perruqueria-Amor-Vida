import bcrypt from 'bcrypt';

const RONDAS_SAL = 12;

export async function hashPassword(passwordPlano: string): Promise<string> {
  return bcrypt.hash(passwordPlano, RONDAS_SAL);
}

export async function compararPassword(passwordPlano: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(passwordPlano, passwordHash);
}
