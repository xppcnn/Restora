import type { BrowserWindowConstructorOptions } from 'electron'

type ControlWindowSizingOptions = Pick<
  BrowserWindowConstructorOptions,
  'fullscreen' | 'fullscreenable' | 'maximizable'
>

export function getControlWindowSizingOptions(
  platform: NodeJS.Platform
): ControlWindowSizingOptions {
  return {
    fullscreen: false,
    fullscreenable: platform !== 'darwin',
    maximizable: true
  }
}
