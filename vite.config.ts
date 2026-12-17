import { version } from './package.json'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __BUILT_AT__: process.env.SOURCE_DATE_EPOCH ? Number(process.env.SOURCE_DATE_EPOCH) * 1000 : Date.now(),
  },
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { watch: { ignored: ['**/src-tauri/**'] } },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          lessons: ['src/entities/library/model/lessons.ts'],
          validation: ['zod'],
          forms: ['react-hook-form', '@hookform/resolvers/zod'],
          navigation: ['react-router-dom'],
          ui: [
            '@base-ui/react/button',
            '@base-ui/react/menu',
            '@base-ui/react/dialog',
            '@base-ui/react/input',
          ],
        },
      },
    },
  },
  clearScreen: false,
})
