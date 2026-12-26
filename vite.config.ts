import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'react'
          }
          return undefined
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  test: {
    // Only this checkout: the default pattern also finds nested git worktrees.
    include: ['tests/*.test.mjs'],
  },
})
