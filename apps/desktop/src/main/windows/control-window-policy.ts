import type { BrowserWindowConstructorOptions } from 'electron'

type ControlWindowSizingOptions = Pick<
  BrowserWindowConstructorOptions,
  'fullscreen' | 'fullscreenable' | 'maximizable'
>

type ControlWindowPresentation = {
  focus(): void
  hide(): void
  isVisible(): boolean
  show(): void
}

type ControlWindowVisibility = Pick<ControlWindowPresentation, 'isVisible'>

type ControlWindowTrayPresentation = {
  hide(): void
  isDestroyed(): boolean
  isFullScreen(): boolean
  once(event: 'leave-full-screen', listener: () => void): unknown
  setFullScreen(fullscreen: boolean): void
}

export function getControlWindowSizingOptions(): ControlWindowSizingOptions {
  return {
    fullscreen: false,
    fullscreenable: true,
    maximizable: true
  }
}

export function beginControlWindowBreakPresentation(
  window: ControlWindowPresentation | undefined
): boolean {
  const shouldRestore = window?.isVisible() ?? false
  if (shouldRestore) window?.hide()
  return shouldRestore
}

export function endControlWindowBreakPresentation(
  window: ControlWindowPresentation | undefined,
  shouldRestore: boolean
): void {
  if (!window || !shouldRestore) return
  window.show()
  window.focus()
}

export function isControlWindowHiddenForBreak(
  window: ControlWindowVisibility | undefined,
  shouldRestore: boolean
): boolean {
  return !shouldRestore || !window || !window.isVisible()
}

export function hideControlWindowToTray(window: ControlWindowTrayPresentation): void {
  if (!window.isFullScreen()) {
    window.hide()
    return
  }

  window.once('leave-full-screen', () => {
    if (!window.isDestroyed()) window.hide()
  })
  window.setFullScreen(false)
}
