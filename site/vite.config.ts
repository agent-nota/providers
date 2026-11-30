import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { normalizeBasePath } from './src/lib/catalog.ts';

// 默认部署在 GitHub Pages 的项目路径下；绑定自定义域名时用 SITE_BASE=/ 切到根路径。
const base = normalizeBasePath(process.env.SITE_BASE ?? '/providers/');

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
});
