import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type {
  AccionCitaInput,
  CrearCitaPublicaInput,
  ListarCitasQuery,
} from '../schemas/citas.schema.js';
import * as citasService from '../services/citas.service.js';
import * as trabajadoresService from '../services/trabajadores.service.js';

const idDe = (req: Request) => Number(req.params.id);

export async function crearPublica(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.status(201).json(await citasService.crearCitaPublica(req.body as CrearCitaPublicaInput));
}

export async function listar(req: Request, res: Response): Promise<void> {
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  res.status(200).json(await citasService.listarCitas(req.query as unknown as ListarCitasQuery, req.usuario.id));
}

export async function miDia(req: Request, res: Response): Promise<void> {
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  const { cerrado } = req.body as { cerrado: boolean };
  res.status(200).json(await trabajadoresService.cambiarMiDia(req.usuario.id, cerrado));
}

export async function trabajadores(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await trabajadoresService.listarParaCitas());
}

// Público: solo el perfil visible y los días que atiende.
export async function trabajadoresPublicos(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await trabajadoresService.listarTrabajadoresPublicos());
}

export async function resumen(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await citasService.obtenerResumen());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await citasService.obtenerCita(idDe(req)));
}

export async function gestionar(req: Request, res: Response): Promise<void> {
  // Queda registrado quién hizo el cambio; nunca se toma del cuerpo.
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  res.status(200).json(await citasService.aplicarAccion(idDe(req), req.body as AccionCitaInput, req.usuario.id));
}
