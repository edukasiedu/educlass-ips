import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Menggunakan VITE_BASE_PATH dari GitHub Actions (mis. /educlass-ips/) atau './' untuk lokal
  base: process.env.VITE_BASE_PATH || './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
