import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@renderer': resolve(__dirname, 'src/renderer/src')
    }
  },
  test: {
    setupFiles: ['./src/renderer/src/test/setup.ts'],
    restoreMocks: true
  }
})
