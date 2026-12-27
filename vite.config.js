import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: { exclude: ['@tldraw/assets'] },
  // Rasmo's page sorter and style picker use these two modules from the pinned SDK.
  resolve: {
    alias: { '@rasmo-tl': fileURLToPath(new URL('./node_modules/tldraw/dist-esm/lib', import.meta.url)) },
  },
})
