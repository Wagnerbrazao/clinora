import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // Útil quando a porta 5173 está ocupada: use VITE_API_URL=/api e o proxy evita CORS.
    proxy: { '/api': 'http://localhost:8000' },
  },
})
