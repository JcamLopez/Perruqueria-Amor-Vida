import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError, NotFoundError, type DetalleValidacion } from '../errors/index.js';
import { CAMPO_ARCHIVO_CONSENTIMIENTO, LIMITES_POR_CAMPO } from '../config/multer.js';

interface RespuestaError {
  status: number;
  cuerpo: {
    ok: false;
    codigo: string;
    mensaje: string;
    detalles?: unknown;
  };
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
};

function traducirErrorZod(error: ZodError): RespuestaError {
  const detalles: DetalleValidacion[] = error.issues.map((issue) => ({
    campo: issue.path.join('.') || 'general',
    mensaje: issue.message,
  }));
  return {
    status: 400,
    cuerpo: {
      ok: false,
      codigo: 'VALIDACION',
      mensaje: 'Los datos enviados no son válidos',
      detalles,
    },
  };
}

function traducirErrorPrisma(error: Prisma.PrismaClientKnownRequestError): RespuestaError | null {
  switch (error.code) {
    case 'P2002':
      return {
        status: 409,
        cuerpo: {
          ok: false,
          codigo: 'REGISTRO_DUPLICADO',
          mensaje: 'Ya existe un registro con ese valor único',
          detalles: error.meta,
        },
      };
    case 'P2025':
      return {
        status: 404,
        cuerpo: {
          ok: false,
          codigo: 'NO_ENCONTRADO',
          mensaje: 'El registro solicitado no existe',
        },
      };
    case 'P2003':
      return {
        status: 409,
        cuerpo: {
          ok: false,
          codigo: 'RELACION_INVALIDA',
          mensaje: 'La operación no se puede completar por una relación con otros registros',
          detalles: error.meta,
        },
      };
    case 'P2034':
      return {
        status: 409,
        cuerpo: {
          ok: false,
          codigo: 'CONFLICTO_CONCURRENTE',
          mensaje: 'Otra operación modificó los mismos datos al mismo tiempo. Inténtalo de nuevo',
        },
      };
    default:
      return null;
  }
}

// Errores lanzados por multer al recibir archivos (tamaño, cantidad o campo inesperado).
// campoEsperado: campo declarado por la ruta (ver recibirArchivo en config/multer.ts).
function traducirErrorMulter(error: multer.MulterError, campoEsperado: string): RespuestaError {
  if (error.code === 'LIMIT_FILE_SIZE') {
    const limite = LIMITES_POR_CAMPO[campoEsperado];
    return {
      status: 413,
      cuerpo: {
        ok: false,
        codigo: 'ARCHIVO_DEMASIADO_GRANDE',
        mensaje: limite
          ? `El archivo supera el tamaño máximo permitido de ${limite}`
          : 'El archivo supera el tamaño máximo permitido',
      },
    };
  }

  const mensajes: Partial<Record<multer.ErrorCode, string>> = {
    LIMIT_FILE_COUNT: 'Solo se permite enviar un archivo',
    LIMIT_UNEXPECTED_FILE: `Envía el archivo en el campo "${campoEsperado}"`,
    LIMIT_FIELD_COUNT: 'No se permiten campos adicionales junto al archivo',
  };
  return {
    status: 400,
    cuerpo: {
      ok: false,
      codigo: 'CARGA_ARCHIVO_INVALIDA',
      mensaje: mensajes[error.code] ?? 'La carga del archivo no es válida',
    },
  };
}

function esErrorHttpPublico(error: unknown): error is { status: number; expose: true; message: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    'expose' in error &&
    typeof error.status === 'number' &&
    error.expose === true &&
    'message' in error &&
    typeof error.message === 'string'
  );
}

function normalizarError(error: unknown, campoArchivo: string): RespuestaError {
  if (error instanceof AppError) {
    const detalles = error.detalles;
    return {
      status: error.statusCode,
      cuerpo: {
        ok: false,
        codigo: error.codigo,
        mensaje: error.message,
        ...(detalles !== undefined ? { detalles } : {}),
      },
    };
  }

  if (error instanceof ZodError) {
    return traducirErrorZod(error);
  }

  if (error instanceof multer.MulterError) {
    return traducirErrorMulter(error, campoArchivo);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const traducido = traducirErrorPrisma(error);
    if (traducido) {
      return traducido;
    }
  }

  // Errores HTTP públicos de middlewares de terceros (p. ej. JSON mal formado o cuerpo demasiado grande).
  if (esErrorHttpPublico(error)) {
    const codigo = error.status === 413 ? 'CARGA_DEMASIADO_GRANDE' : 'PETICION_INVALIDA';
    return {
      status: error.status,
      cuerpo: {
        ok: false,
        codigo,
        mensaje:
          error.status === 413
            ? 'El contenido enviado supera el tamaño permitido'
            : 'La petición no es válida',
      },
    };
  }

  return {
    status: 500,
    cuerpo: {
      ok: false,
      codigo: 'ERROR_INTERNO',
      mensaje: 'Ocurrió un error interno en el servidor',
    },
  };
}

export const errorMiddleware: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (
    !(error instanceof AppError) &&
    !(error instanceof ZodError) &&
    !(error instanceof multer.MulterError) &&
    !esErrorHttpPublico(error)
  ) {
    console.error(error);
  }

  const campoLocal: unknown = res.locals.campoArchivo;
  const campoArchivo = typeof campoLocal === 'string' ? campoLocal : CAMPO_ARCHIVO_CONSENTIMIENTO;
  const respuesta = normalizarError(error, campoArchivo);
  res.status(respuesta.status).json(respuesta.cuerpo);
};
