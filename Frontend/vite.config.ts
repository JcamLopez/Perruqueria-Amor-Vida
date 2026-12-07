import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // En desarrollo, las peticiones a /api se reenvían a la API del Backend.
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      // Sitemap dinámico generado por el Backend.
      '/sitemap.xml': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      // Imágenes públicas del catálogo servidas por el Backend (uploads/publico).
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
