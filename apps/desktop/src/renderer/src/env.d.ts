/// <reference types="vite/client" />

import type { BreakRendererApi, RestoraRendererApi } from '@restora/shared-types'

declare global {
  interface Window {
    restora: RestoraRendererApi
    restoraBreak: BreakRendererApi
  }
}

export {}
