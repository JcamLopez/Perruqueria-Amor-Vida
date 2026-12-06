import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type { HistorialQuery } from '../schemas/ordenes.schema.js';
import type {
  BuscarProductosVentaQuery,
  BuscarPropietariosVentaQuery,
  CotizarVentaInput,
  CrearVentaInput,
  ListarVentasQuery,
  OrdenesPendientesQuery,
} from '../schemas/ventas.schema.js';
import * as ventasService from '../services/ventas.service.js';

// validate.middleware reemplaza req.query por la consulta ya validada y transformada.
const consultaDe = <T>(req: Request): T => req.query as unknown as T;

export async function listar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ventasService.listarVentas(consultaDe<ListarVentasQuery>(req)));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ventasService.obtenerVenta(Number(req.params.id)));
}

export async function cotizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ventasService.cotizarVenta(req.body as CotizarVentaInput));
}

export async function registrar(req: Request, res: Response): Promise<void> {
  // La venta queda a nombre de quien tiene la sesión; nunca se toma del cuerpo.
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  res.status(201).json(await ventasService.registrarVenta(req.body as CrearVentaInput, req.usuario.id));
}

export async function buscarPropietarios(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ventasService.buscarPropietariosParaVenta(consultaDe<BuscarPropietariosVentaQuery>(req)));
}

export async function buscarProductos(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ventasService.buscarProductosParaVenta(consultaDe<BuscarProductosVentaQuery>(req)));
}

export async function ordenesPendientes(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ventasService.listarOrdenesPorCobrar(consultaDe<OrdenesPendientesQuery>(req)));
}

export async function comprasPropietario(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await ventasService.comprasDePropietario(Number(req.params.id), consultaDe<HistorialQuery>(req)));
}
