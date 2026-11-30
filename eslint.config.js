import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import globals from 'globals'

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'public/**',
      '**/*.backup.*',
      '**/*.optimized.*',
      'coverage/**',
      'test-results/**',
      'playwright-report/**',
      'pacts/**',
      'reports/**'
    ]
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node, ...globals.es2022 }
    },
    rules: { 'vue/multi-word-component-names': 'off', 'no-console': 'off', 'no-debugger': 'off' }
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { ecmaVersion: 2022, sourceType: 'module' }
    }
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.d.ts'],
    languageOptions: { parserOptions: { ecmaVersion: 2022, sourceType: 'module' } },
    rules: { 'no-undef': 'off', 'no-unused-vars': 'off', 'no-useless-escape': 'off' }
  },
  {
    files: ['tests/perf/**/*.js'],
    languageOptions: { globals: { __ENV: 'readonly' } }
  },
  {
    files: ['tests/**/*.js', 'tests/**/*.test.js'],
    languageOptions: {
      globals: {
        ...globals.jest,
        vi: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        describe: 'readonly',
        afterEach: 'readonly',
        test: 'readonly'
      }
    }
  }
]
