import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rawSiteUrl =
  process.env.VITE_SITE_URL || 'https://edu-quiz-play.terry-lee-0427.workers.dev/';
const normalizedSiteUrl = rawSiteUrl.endsWith('/') ? rawSiteUrl : `${rawSiteUrl}/`;
process.env.VITE_SITE_URL = normalizedSiteUrl;

let appVersion = 'dev';
try {
  appVersion = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
} catch {
  // ignore if git metadata unavailable
}

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  base: command === 'build' ? (process.env.VITE_BASE_PATH || '/') : '/',
  build: {
    chunkSizeWarningLimit: 600,
  },
}));
