import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type {
  ActualizarOrdenInput,
  BuscarMascotasOrdenQuery,
  CambiarEstadoOrdenInput,
  CatalogoOrdenQuery,
  CotizarOrdenInput,
  CrearOrdenInput,
  HistorialQuery,
  ListarOrdenesQuery,
} from '../schemas/ordenes.schema.js';
import * as ordenesService from '../services/ordenes.service.js';

// validate.middleware reemplaza req.query por la consulta ya validada y transformada.
const consultaDe = <T>(req: Request): T => req.query as unknown as T;

export async function listar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ordenesService.listarOrdenes(consultaDe<ListarOrdenesQuery>(req)));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ordenesService.obtenerOrden(Number(req.params.id)));
}

export async function buscarMascotas(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ordenesService.buscarMascotasParaOrden(consultaDe<BuscarMascotasOrdenQuery>(req)));
}

export async function catalogo(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ordenesService.obtenerCatalogoParaOrden(consultaDe<CatalogoOrdenQuery>(req)));
}

export async function cotizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ordenesService.cotizarOrden(req.body as CotizarOrdenInput));
}

export async function crear(req: Request, res: Response): Promise<void> {
  // La orden queda a nombre de quien tiene la sesión; nunca se toma del cuerpo.
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  res.status(201).json(await ordenesService.crearOrden(req.body as CrearOrdenInput, req.usuario.id));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ordenesService.actualizarOrden(Number(req.params.id), req.body as ActualizarOrdenInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { estado } = req.body as CambiarEstadoOrdenInput;
  res.status(200).json(await ordenesService.cambiarEstadoOrden(Number(req.params.id), estado));
}

export async function historialMascota(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await ordenesService.historialDeMascota(Number(req.params.id), consultaDe<HistorialQuery>(req)));
}

export async function historialPropietario(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await ordenesService.historialDePropietario(Number(req.params.id), consultaDe<HistorialQuery>(req)));
}
