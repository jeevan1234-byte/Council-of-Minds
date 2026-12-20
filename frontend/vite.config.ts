import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The backend CORS allow-list (backend/.env.example) permits
// http://localhost:5173 and http://localhost:3000, so the dev server is
// pinned to 5173. Override the API location with VITE_API_BASE_URL.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
  },
});
