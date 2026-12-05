import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  base: command === 'build' ? (process.env.VITE_BASE_PATH || '/') : '/',
  build: {
    chunkSizeWarningLimit: 600,
  },
}));
