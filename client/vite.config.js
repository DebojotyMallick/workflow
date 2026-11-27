import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Browser calls /api/* -> Vite forwards to Express. The Gemini key never reaches the browser.
    proxy: { '/api': { target: process.env.VITE_API_TARGET || 'http://localhost:5001', changeOrigin: true } },
  },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
});
