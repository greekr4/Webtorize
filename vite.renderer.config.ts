import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  server: {
    host: '127.0.0.1',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src/renderer'),
    },
  },
  esbuild: {
    jsx: 'automatic',
  },
  css: {
    postcss: './postcss.config.js',
  },
});
