import fs from 'node:fs';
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

let swVersion = 'v21';
try {
  const swContent = fs.readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8');
  const match = swContent.match(/const\s+CACHE_NAME\s*=\s*['"]edu-quiz-play-(v\d+)['"]/);
  if (match) swVersion = match[1];
} catch {
  // fallback to default if sw.js cannot be read
}

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __SW_VERSION__: JSON.stringify(swVersion),
  },
  base: command === 'build' ? (process.env.VITE_BASE_PATH || '/') : '/',
  build: {
    chunkSizeWarningLimit: 600,
  },
}));
