/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' para que funcione dentro de la app nativa (Capacitor) y en cualquier carpeta web
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    rollupOptions: { output: { manualChunks: { phaser: ['phaser'], react: ['react', 'react-dom'] } } },
  },
  test: { environment: 'jsdom', include: ['src/**/*.test.ts'] },
})
