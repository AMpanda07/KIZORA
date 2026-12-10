import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Plugin to copy static files during build
function copyStaticFiles() {
  return {
    name: 'copy-static-files',
    writeBundle() {
      const srcCss = path.join(__dirname, 'public', 'kizora.css');
      const destCss = path.join(__dirname, 'dist', 'kizora.css');
      if (fs.existsSync(srcCss) && fs.existsSync(path.join(__dirname, 'dist'))) {
        fs.copyFileSync(srcCss, destCss);
        console.log('Copied kizora.css to dist/');
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), copyStaticFiles()],
  resolve: {
    alias: {
      '@': path.join(__dirname, './src'),
    },
  },
  server: {
    port: 5182,
    open: false,
    proxy: {
      '/api': {
        // Local backend by default; set KIZORA_API_TARGET to test against a remote API
        target: process.env.KIZORA_API_TARGET || 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    cssCodeSplit: true,
  },
});