export default {
  testRunner: 'vitest',
  coverageAnalysis: 'off',
  reporters: ['clear-text', 'progress'],
  mutate: ['src/utils/quota-calculator.js'],
  vitest: { configFile: 'vite.config.ts' },
  thresholds: { high: 80, low: 60, break: 50 }
}
