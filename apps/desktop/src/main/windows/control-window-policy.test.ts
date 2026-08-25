import { describe, expect, it } from 'vitest'

import { getControlWindowSizingOptions } from './control-window-policy'

describe('control window policy', () => {
  it('uses maximize and restore instead of macOS native fullscreen', () => {
    expect(getControlWindowSizingOptions('darwin')).toEqual({
      fullscreen: false,
      fullscreenable: false,
      maximizable: true
    })
  })

  it('keeps standard fullscreen support on Windows and Linux', () => {
    expect(getControlWindowSizingOptions('win32')).toMatchObject({
      fullscreenable: true,
      maximizable: true
    })
    expect(getControlWindowSizingOptions('linux')).toMatchObject({
      fullscreenable: true,
      maximizable: true
    })
  })
})
