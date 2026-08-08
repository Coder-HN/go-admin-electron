import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['dist/**', 'node_modules/**'],
  },
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'shared'),
      '@config': resolve(__dirname, 'config'),
      '@assets': resolve(__dirname, 'assets'),
    },
  },
})
