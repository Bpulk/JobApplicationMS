import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const frontendDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/companies': 'http://localhost:8084',
      '/jobs': 'http://localhost:8084',
      '/reviews': 'http://localhost:8084',
    },
  },
  build: {
    outDir: resolve(frontendDir, '../gateway/src/main/resources/static'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replaceAll('\\', '/');
          if (modulePath.includes('/node_modules/@mui/') || modulePath.includes('/node_modules/@emotion/')) return 'mui';
          if (modulePath.includes('/node_modules/react-dom/') || modulePath.includes('/node_modules/react/')) return 'react';
          if (modulePath.includes('/node_modules/motion/')) return 'motion';
        },
      },
    },
  },
});
