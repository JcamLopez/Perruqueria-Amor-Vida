import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarCampanaInput,
  BuscarPropietariosFidelizacionQuery,
  CrearCampanaInput,
  ListarCampanasQuery,
  ListarRedencionesQuery,
  ProgresoQuery,
  RedimirInput,
} from '../schemas/fidelizacion.schema.js';
import * as fidelizacionService from '../services/fidelizacion.service.js';

// validate.middleware reemplaza req.query por la consulta ya validada y transformada.
const consultaDe = <T>(req: Request): T => req.query as unknown as T;

export async function listarCampanas(req: Request, res: Response): Promise<void> {
  res.status(200).json(await fidelizacionService.listarCampanas(consultaDe<ListarCampanasQuery>(req)));
}

export async function obtenerCampana(req: Request, res: Response): Promise<void> {
  res.status(200).json(await fidelizacionService.obtenerCampana(Number(req.params.id)));
}

export async function crearCampana(req: Request, res: Response): Promise<void> {
  res.status(201).json(await fidelizacionService.crearCampana(req.body as CrearCampanaInput));
}

export async function actualizarCampana(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await fidelizacionService.actualizarCampana(Number(req.params.id), req.body as ActualizarCampanaInput));
}

export async function cambiarEstadoCampana(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await fidelizacionService.cambiarEstadoCampana(Number(req.params.id), activo));
}

export async function buscarPropietarios(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await fidelizacionService.buscarPropietarios(consultaDe<BuscarPropietariosFidelizacionQuery>(req)));
}

export async function obtenerProgreso(req: Request, res: Response): Promise<void> {
  const { pendientes = false } = consultaDe<ProgresoQuery>(req);
  res.status(200).json(await fidelizacionService.obtenerProgreso(Number(req.params.propietarioId), pendientes));
}

export async function redimir(req: Request, res: Response): Promise<void> {
  // La entrega queda a nombre de quien tiene la sesión; nunca se toma del cuerpo.
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  res.status(201).json(await fidelizacionService.redimirPremio(req.body as RedimirInput, req.usuario.id));
}

export async function listarRedenciones(req: Request, res: Response): Promise<void> {
  res.status(200).json(await fidelizacionService.listarRedenciones(consultaDe<ListarRedencionesQuery>(req)));
}
