import type { Request, Response } from 'express';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarMascotaInput,
  CrearMascotaInput,
  DescargarConsentimientoQuery,
  ListarMascotasQuery,
} from '../schemas/mascotas.schema.js';
import * as consentimientosService from '../services/consentimientos.service.js';
import * as mascotasService from '../services/mascotas.service.js';
import { enviarArchivoPrivado } from '../utils/entrega.js';

export async function listar(req: Request, res: Response): Promise<void> {
  // validate.middleware reemplaza req.query por la consulta ya validada y transformada.
  const consulta = req.query as unknown as ListarMascotasQuery;
  res.status(200).json(await mascotasService.listarMascotas(consulta));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await mascotasService.obtenerMascota(Number(req.params.id)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await mascotasService.crearMascota(req.body as CrearMascotaInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await mascotasService.actualizarMascota(Number(req.params.id), req.body as ActualizarMascotaInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await mascotasService.cambiarEstadoMascota(Number(req.params.id), activo));
}

export async function estadoConsentimiento(req: Request, res: Response): Promise<void> {
  res.status(200).json(await consentimientosService.obtenerEstadoConsentimiento(Number(req.params.id)));
}

export async function subirConsentimiento(req: Request, res: Response): Promise<void> {
  const resultado = await consentimientosService.guardarConsentimiento(Number(req.params.id), req.file);
  res.status(resultado.reemplazado ? 200 : 201).json(resultado);
}

export async function descargarConsentimiento(req: Request, res: Response): Promise<void> {
  const { descargar } = req.query as unknown as DescargarConsentimientoQuery;
  const archivo = await consentimientosService.obtenerArchivoConsentimiento(Number(req.params.id));

  // El nombre de descarga se genera en el servidor (solo [a-z0-9-.]), seguro para la cabecera.
  const disposicion = descargar ? 'attachment' : 'inline';
  res.setHeader('Content-Type', archivo.mime);
  res.setHeader('Content-Disposition', `${disposicion}; filename="${archivo.nombreDescarga}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  enviarArchivoPrivado(res, archivo);
}
