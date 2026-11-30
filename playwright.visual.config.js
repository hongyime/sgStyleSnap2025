import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/visual',
  timeout: 30000,
  reporter: 'list',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.05 } },
  use: {
    baseURL: 'http://127.0.0.1:4491',
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
    colorScheme: 'light'
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } }
  ],
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4491 --strictPort',
    url: 'http://127.0.0.1:4491',
    reuseExistingServer: false,
    timeout: 30000,
    env: {
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_ANON_KEY: '',
      VITE_CLOUDINARY_CLOUD_NAME: '',
      VITE_CLOUDINARY_UPLOAD_PRESET: ''
    }
  }
})
