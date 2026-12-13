import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Dev: /api is proxied to Express so the HTTP-only auth cookie stays same-origin.
export default defineConfig({ plugins: [react()], server: { port: 5173, proxy: { '/api': 'http://localhost:5000' } } });
