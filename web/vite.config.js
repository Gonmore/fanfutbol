import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    open: process.env.VITE_OPEN_BROWSER === '1'
  },
  preview: {
    port: 3000,
    host: true
  },
  resolve: {
    alias: {
      '@': '/src',
      '@components': '/src/components',
      '@pages': '/src/pages',
      '@hooks': '/src/hooks',
      '@services': '/src/services',
      '@utils': '/src/utils',
      '@store': '/src/store',
      '@assets': '/src/assets',
      '@styles': '/src/styles'
    }
  }
})