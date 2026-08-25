import { describe, expect, it } from 'vitest'

import {
  beginControlWindowBreakPresentation,
  endControlWindowBreakPresentation,
  getControlWindowSizingOptions,
  hideControlWindowToTray,
  isControlWindowHiddenForBreak
} from './control-window-policy'

describe('control window policy', () => {
  it('allows macOS native fullscreen so the system can reveal controls on top-edge hover', () => {
    expect(getControlWindowSizingOptions()).toEqual({
      fullscreen: false,
      fullscreenable: true,
      maximizable: true
    })
  })

  it('temporarily hides a visible control window during a break and restores it afterward', () => {
    const calls: string[] = []
    const window = {
      focus: () => calls.push('focus'),
      hide: () => calls.push('hide'),
      isVisible: () => true,
      show: () => calls.push('show')
    }

    const shouldRestore = beginControlWindowBreakPresentation(window)
    endControlWindowBreakPresentation(window, shouldRestore)

    expect(shouldRestore).toBe(true)
    expect(calls).toEqual(['hide', 'show', 'focus'])
  })

  it('keeps a previously hidden control window hidden after the break', () => {
    const calls: string[] = []
    const window = {
      focus: () => calls.push('focus'),
      hide: () => calls.push('hide'),
      isVisible: () => false,
      show: () => calls.push('show')
    }

    const shouldRestore = beginControlWindowBreakPresentation(window)
    endControlWindowBreakPresentation(window, shouldRestore)

    expect(shouldRestore).toBe(false)
    expect(calls).toEqual([])
  })

  it('waits for a previously visible control window to finish hiding', () => {
    expect(isControlWindowHiddenForBreak({ isVisible: () => true }, true)).toBe(false)
    expect(isControlWindowHiddenForBreak({ isVisible: () => false }, true)).toBe(true)
    expect(isControlWindowHiddenForBreak({ isVisible: () => true }, false)).toBe(true)
  })

  it('leaves native fullscreen before hiding the control window to the tray', () => {
    const calls: string[] = []
    let onLeaveFullScreen: (() => void) | undefined
    const window = {
      hide: () => calls.push('hide'),
      isDestroyed: () => false,
      isFullScreen: () => true,
      once: (_event: 'leave-full-screen', listener: () => void) => {
        calls.push('wait:leave-full-screen')
        onLeaveFullScreen = listener
      },
      setFullScreen: (fullscreen: boolean) => calls.push(`fullscreen:${String(fullscreen)}`)
    }

    hideControlWindowToTray(window)
    expect(calls).toEqual(['wait:leave-full-screen', 'fullscreen:false'])

    onLeaveFullScreen?.()
    expect(calls).toEqual(['wait:leave-full-screen', 'fullscreen:false', 'hide'])
  })

  it('hides a windowed control window immediately', () => {
    const calls: string[] = []
    const window = {
      hide: () => calls.push('hide'),
      isDestroyed: () => false,
      isFullScreen: () => false,
      once: () => calls.push('wait:leave-full-screen'),
      setFullScreen: (fullscreen: boolean) => calls.push(`fullscreen:${String(fullscreen)}`)
    }

    hideControlWindowToTray(window)

    expect(calls).toEqual(['hide'])
  })
})
