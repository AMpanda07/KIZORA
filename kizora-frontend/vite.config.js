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
      
      // Copy manifest and sw.js for PWA
      const manifestSrc = path.join(__dirname, 'public', 'manifest.json');
      const manifestDest = path.join(__dirname, 'dist', 'manifest.json');
      if (fs.existsSync(manifestSrc)) {
        fs.copyFileSync(manifestSrc, manifestDest);
        console.log('Copied manifest.json to dist/');
      }
      
      const swSrc = path.join(__dirname, 'public', 'sw.js');
      const swDest = path.join(__dirname, 'dist', 'sw.js');
      if (fs.existsSync(swSrc)) {
        fs.copyFileSync(swSrc, swDest);
        console.log('Copied sw.js to dist/');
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
        // Production backend; can be overridden with KIZORA_API_TARGET
        target: process.env.KIZORA_API_TARGET || 'https://kizora-backend.vercel.app',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    cssCodeSplit: true,
    envPrefix: ['VITE'],
  },
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(
      process.env.VITE_API_BASE_URL || 'https://kizora-backend.vercel.app'
    ),
  },
});