import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rawSiteUrl =
  process.env.VITE_SITE_URL || 'https://edu-quiz-play.terry-lee-0427.workers.dev/';
const normalizedSiteUrl = rawSiteUrl.endsWith('/') ? rawSiteUrl : `${rawSiteUrl}/`;
process.env.VITE_SITE_URL = normalizedSiteUrl;

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  base: command === 'build' ? (process.env.VITE_BASE_PATH || '/') : '/',
  build: {
    chunkSizeWarningLimit: 600,
  },
}));
