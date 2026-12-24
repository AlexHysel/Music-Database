import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/search': {
        target: 'http://localhost:5252',
        changeOrigin: true,
        secure: false,
      },
      '/album': { target: 'http://localhost:5252', changeOrigin: true, secure: false },
      '/artist': { target: 'http://localhost:5252', changeOrigin: true, secure: false },
      '/track': { target: 'http://localhost:5252', changeOrigin: true, secure: false },
      '/user': { target: 'http://localhost:5252', changeOrigin: true, secure: false },
      '/login': { target: 'http://localhost:5252', changeOrigin: true, secure: false },
      '/signup': { target: 'http://localhost:5252', changeOrigin: true, secure: false },
    }
  }
})
