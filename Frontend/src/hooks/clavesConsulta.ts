// Claves raíz de React Query compartidas entre módulos que se invalidan mutuamente.
export const CLAVE_PROPIETARIOS = ['propietarios'] as const;
export const CLAVE_MASCOTAS = ['mascotas'] as const;
export const CLAVE_SERVICIOS = ['servicios'] as const;
export const CLAVE_PAQUETES = ['paquetes'] as const;
export const CLAVE_PROMOCIONES = ['promociones'] as const;
export const CLAVE_ORDENES = ['ordenes'] as const;
export const CLAVE_PRODUCTOS = ['productos'] as const;
export const CLAVE_CATEGORIAS = ['categorias-productos'] as const;
export const CLAVE_VENTAS = ['ventas'] as const;
export const CLAVE_FIDELIZACION = ['fidelizacion'] as const;
export const CLAVE_DASHBOARD = ['dashboard'] as const;
export const CLAVE_NEGOCIO = ['negocio'] as const;
export const CLAVE_CATALOGO_PUBLICO = ['catalogo-publico'] as const;
export const CLAVE_FOTOS = ['fotos-privadas'] as const;
export const CLAVE_GALERIA = ['galeria'] as const;
export const CLAVE_NOTICIAS = ['noticias'] as const;
export const CLAVE_ADOPCION = ['adopcion'] as const;
// Cuelga de la clave del catálogo: lo que lo invalida también refresca la vitrina de adopción.
export const CLAVE_ADOPCION_PUBLICA = ['catalogo-publico', 'adopcion'] as const;
export const CLAVE_GANADORES = ['ganadores'] as const;
export const CLAVE_CITAS = ['citas'] as const;
export const CLAVE_TRABAJADORES = ['trabajadores'] as const;
