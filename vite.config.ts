import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: true, port: 5173 },
  build: {
    // The Firebase SDK chunk (~136 kB gzip) is the floor for a Firestore web app.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Keep the Firebase SDK in its own chunk so menu UI changes don't bust its cache.
        // The static (GitHub Pages) build has no Firebase at all.
        manualChunks: mode === 'static' ? undefined : { firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'] },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
