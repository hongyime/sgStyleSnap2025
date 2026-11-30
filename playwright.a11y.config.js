import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/a11y',
  timeout: 30000,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4490' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } }
  ],
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4490 --strictPort',
    url: 'http://127.0.0.1:4490',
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
