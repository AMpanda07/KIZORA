import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    port: 6702,
    proxy: {
      '/api': {
        target: process.env.KIZORA_API_TARGET || 'http://127.0.0.1:6701',
        changeOrigin: true,
        secure: false,
      },
      '/health': {
        target: process.env.KIZORA_API_TARGET || 'http://127.0.0.1:6701',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
