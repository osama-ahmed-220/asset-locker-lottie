import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['packages/core/src/**/*.ts'],
      // Type-only modules (interfaces) and barrel re-exports have no runtime code.
      exclude: ['**/services/context.ts', '**/types.ts', '**/index.ts'],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
    include: ['packages/**/*.{test,spec}.ts'],
  },
})
