import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['apps/web/e2e/**'],
  },
  resolve: {
    alias: {
      '@athleteos/formula': resolve(__dirname, 'packages/formula/src/index.ts'),
      '@athleteos/confidence': resolve(__dirname, 'packages/confidence/src/index.ts'),
      '@athleteos/types': resolve(__dirname, 'packages/types/src/index.ts'),
    },
  },
})
