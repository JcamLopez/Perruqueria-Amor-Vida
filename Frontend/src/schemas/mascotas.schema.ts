import { z } from 'zod';
import type { MascotaPayload } from '../types/mascotas.types';
import { hoyCalendario } from '../utils/fechas';

export type ModoEdad = 'fecha' | 'manual';

const textoOpcional = (etiqueta: string, maximo: number) =>
  z
    .string()
    .trim()
    .max(maximo, { error: `${etiqueta} no puede superar ${maximo} caracteres` });

// Mismas reglas que Backend/src/schemas/mascotas.schema.ts. La edad se registra de una sola forma:
// el modo no elegido se envía como null, así nunca viajan la fecha y la edad manual a la vez.
export const mascotaSchema = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(1, { error: 'Escribe el nombre de la mascota' })
      .max(80, { error: 'El nombre no puede superar 80 caracteres' }),
    propietarioId: z
      .number({ error: 'Selecciona el propietario' })
      .int({ error: 'Selecciona el propietario' })
      .positive({ error: 'Selecciona el propietario' }),
    especie: z.string().pipe(z.enum(['PERRO', 'GATO'], { error: 'Selecciona la especie' })),
    raza: textoOpcional('La raza', 80),
    temperamento: z.string().pipe(z.enum(['DOCIL', 'NERVIOSO', 'BRAVO'], { error: 'Selecciona el temperamento' })),
    modoEdad: z.enum(['fecha', 'manual']),
    fechaNacimiento: z.string(),
    edadManual: textoOpcional('La edad', 50),
    descripcion: textoOpcional('Las notas', 2000),
  })
  .superRefine((datos, contexto) => {
    if (datos.modoEdad !== 'fecha' || datos.fechaNacimiento === '') return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fechaNacimiento)) {
      contexto.addIssue({ code: 'custom', path: ['fechaNacimiento'], message: 'La fecha no es válida' });
    } else if (datos.fechaNacimiento > hoyCalendario()) {
      contexto.addIssue({
        code: 'custom',
        path: ['fechaNacimiento'],
        message: 'La fecha de nacimiento no puede ser futura',
      });
    }
  })
  .transform(
    (datos): MascotaPayload => ({
      propietarioId: datos.propietarioId,
      nombre: datos.nombre,
      especie: datos.especie,
      raza: datos.raza === '' ? null : datos.raza,
      temperamento: datos.temperamento,
      fechaNacimiento: datos.modoEdad === 'fecha' && datos.fechaNacimiento !== '' ? datos.fechaNacimiento : null,
      edadManual: datos.modoEdad === 'manual' && datos.edadManual !== '' ? datos.edadManual : null,
      descripcion: datos.descripcion === '' ? null : datos.descripcion,
    }),
  );

export type MascotaFormularioEntrada = z.input<typeof mascotaSchema>;
