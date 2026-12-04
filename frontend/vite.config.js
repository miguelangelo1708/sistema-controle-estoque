import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Permite que o servidor seja acessado na rede local
    allowedHosts: ['caixa1'], // Autoriza explicitamente o host "caixa1"
    port: 5173,

    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/modo': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      }
    }
  }
})
