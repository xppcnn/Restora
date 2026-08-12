import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin({ exclude: ['@restora/domain', '@restora/shared-types'] })]
  },
  preload: {
    plugins: [externalizeDepsPlugin({ exclude: ['@restora/domain', '@restora/shared-types'] })],
    build: {
      rollupOptions: {
        input: {
          control: resolve('src/preload/control.ts'),
          break: resolve('src/preload/break.ts')
        }
      }
    }
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        input: {
          control: resolve('src/renderer/control.html'),
          break: resolve('src/renderer/break.html')
        }
      }
    }
  }
})
