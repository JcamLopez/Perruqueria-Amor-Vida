import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { opcionesCors } from './config/cors.js';
import { CARPETA_PUBLICA } from './config/multer.js';
import { sitemap } from './controllers/publico.controller.js';
import { errorMiddleware, notFoundHandler } from './middlewares/error.middleware.js';
import { apiRouter } from './routes/index.js';

export const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors(opcionesCors));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Solo la carpeta pública (imágenes del catálogo). Los consentimientos viven en uploads/privado
// y únicamente se entregan por un endpoint autenticado.
app.use(
  '/uploads',
  express.static(CARPETA_PUBLICA, {
    index: false,
    dotfiles: 'ignore',
    redirect: false,
    maxAge: '7d',
    // El Frontend puede estar en otro origen: helmet por defecto bloquea recursos cross-origin.
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  }),
);

// En la raíz (no bajo /api): es donde lo buscan los buscadores.
app.get('/sitemap.xml', sitemap);

app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorMiddleware);
