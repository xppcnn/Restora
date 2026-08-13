import { describe, expect, it } from 'vitest'

import {
  getBreakWindowFullscreenOptions,
  isBreakWindowCoveringDisplay
} from './break-window-policy'

const displayBounds = { x: 0, y: 0, width: 1512, height: 982 }

describe('break window policy', () => {
  it('uses simple fullscreen on macOS without kiosk mode', () => {
    expect(getBreakWindowFullscreenOptions('darwin')).toEqual({
      fullscreen: false,
      fullscreenable: true,
      kiosk: false,
      simpleFullscreen: true
    })
  })

  it('uses regular fullscreen on Windows and Linux', () => {
    expect(getBreakWindowFullscreenOptions('win32')).toMatchObject({
      fullscreen: true,
      fullscreenable: true,
      kiosk: false,
      simpleFullscreen: false
    })
    expect(getBreakWindowFullscreenOptions('linux')).toMatchObject({
      fullscreen: true,
      fullscreenable: true,
      kiosk: false,
      simpleFullscreen: false
    })
  })

  it('requires visibility, fullscreen state, and exact display coverage', () => {
    const coveringWindow = {
      getBounds: () => displayBounds,
      getContentBounds: () => displayBounds,
      isFullScreen: () => false,
      isSimpleFullScreen: () => true,
      isVisible: () => true
    }

    expect(isBreakWindowCoveringDisplay(coveringWindow, displayBounds, 'darwin')).toBe(true)
    expect(
      isBreakWindowCoveringDisplay(
        { ...coveringWindow, isSimpleFullScreen: () => false },
        displayBounds,
        'darwin'
      )
    ).toBe(false)
    expect(
      isBreakWindowCoveringDisplay(
        { ...coveringWindow, getBounds: () => ({ ...displayBounds, height: 900 }) },
        displayBounds,
        'darwin'
      )
    ).toBe(false)
    expect(
      isBreakWindowCoveringDisplay(
        { ...coveringWindow, getContentBounds: () => ({ ...displayBounds, y: 25 }) },
        displayBounds,
        'darwin'
      )
    ).toBe(false)
  })
})
