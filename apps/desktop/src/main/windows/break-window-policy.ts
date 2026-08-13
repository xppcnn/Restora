import type { BrowserWindowConstructorOptions, Rectangle } from 'electron'

type FullscreenOptions = Pick<
  BrowserWindowConstructorOptions,
  'fullscreen' | 'fullscreenable' | 'kiosk' | 'simpleFullscreen'
>

type BreakWindowInspection = {
  getBounds(): Rectangle
  getContentBounds(): Rectangle
  isFullScreen(): boolean
  isSimpleFullScreen(): boolean
  isVisible(): boolean
}

export function getBreakWindowFullscreenOptions(platform: NodeJS.Platform): FullscreenOptions {
  const isMac = platform === 'darwin'

  return {
    fullscreen: !isMac,
    fullscreenable: true,
    kiosk: false,
    simpleFullscreen: isMac
  }
}

export function isBreakWindowCoveringDisplay(
  window: BreakWindowInspection,
  displayBounds: Rectangle,
  platform: NodeJS.Platform
): boolean {
  const bounds = window.getBounds()
  const contentBounds = window.getContentBounds()
  const isFullscreen = platform === 'darwin' ? window.isSimpleFullScreen() : window.isFullScreen()

  const coversDisplay = (rectangle: Rectangle): boolean =>
    rectangle.x === displayBounds.x &&
    rectangle.y === displayBounds.y &&
    rectangle.width === displayBounds.width &&
    rectangle.height === displayBounds.height

  return window.isVisible() && isFullscreen && coversDisplay(bounds) && coversDisplay(contentBounds)
}
