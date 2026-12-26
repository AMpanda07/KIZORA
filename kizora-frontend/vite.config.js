import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function moveScriptToBody() {
  return {
    name: 'move-script-to-body',
    apply: 'build',
    transformIndexHtml(html) {
      // Move script tag from head to end of body
      const scriptMatch = html.match(/<script type="module"[^>]*>.*?<\/script>/s);
      if (scriptMatch) {
        const scriptTag = scriptMatch[0];
        // Remove script from current position
        html = html.replace(scriptTag, '');
        // Add script at end of body, before closing tag
        html = html.replace('</body>', `${scriptTag}\n</body>`);
      }
      return html;
    },
  };
}

export default defineConfig({
  plugins: [react(), moveScriptToBody()],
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
  build: {
    rollupOptions: {
      output: {
        // Make sure the script is generated in the right order
        manualChunks: undefined,
        // Ensure clean asset paths
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});