import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  test: {
    environment: 'node',
    globals: true,
    pool: 'forks',
    maxWorkers: 1,
    minWorkers: 1,
    include: [
      'tests/integration/integration-depth.test.js',
      'tests/contract/**/*.test.js',
      'tests/pact/**/*.test.js',
      'tests/property/**/*.test.js'
    ],
    exclude: ['node_modules/**'],
    testTimeout: 30000,
    hookTimeout: 30000
  }
})
