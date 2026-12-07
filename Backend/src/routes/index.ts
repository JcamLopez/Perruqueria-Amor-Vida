import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { categoriasProductosRouter } from './categorias-productos.routes.js';
import { fidelizacionRouter } from './fidelizacion.routes.js';
import { dashboardRouter } from './dashboard.routes.js';
import { healthRouter } from './health.routes.js';
import { mascotasRouter } from './mascotas.routes.js';
import { ordenesRouter } from './ordenes.routes.js';
import { paquetesRouter } from './paquetes.routes.js';
import { permisosRouter } from './permisos.routes.js';
import { promocionesRouter } from './promociones.routes.js';
import { productosRouter } from './productos.routes.js';
import { propietariosRouter } from './propietarios.routes.js';
import { rolesRouter } from './roles.routes.js';
import { serviciosRouter } from './servicios.routes.js';
import { usuariosRouter } from './usuarios.routes.js';
import { ventasRouter } from './ventas.routes.js';

// Todas las rutas de la API se montan bajo /api desde app.ts.
export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/permisos', permisosRouter);
apiRouter.use('/roles', rolesRouter);
apiRouter.use('/usuarios', usuariosRouter);
apiRouter.use('/propietarios', propietariosRouter);
apiRouter.use('/mascotas', mascotasRouter);
apiRouter.use('/servicios', serviciosRouter);
apiRouter.use('/paquetes', paquetesRouter);
apiRouter.use('/promociones', promocionesRouter);
apiRouter.use('/ordenes', ordenesRouter);
apiRouter.use('/categorias-productos', categoriasProductosRouter);
apiRouter.use('/productos', productosRouter);
apiRouter.use('/ventas', ventasRouter);
apiRouter.use('/fidelizacion', fidelizacionRouter);
apiRouter.use('/dashboard', dashboardRouter);
