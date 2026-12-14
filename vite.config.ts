import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      usePolling: true,
      interval: 1000,
      ignored: [
        '**/projects/**',
        '**/studio-settings.json',
        '**/.env',
        '**/dist/**',
      ],
    },
    proxy: {
      '/api': 'http://127.0.0.1:3001',
      '/media': 'http://127.0.0.1:3001',
      '/renders': 'http://127.0.0.1:3001',
    },
  },
});
