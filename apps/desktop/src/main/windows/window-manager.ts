import type { AppSnapshot } from '@restora/shared-types'
import { app, BrowserWindow, screen, shell, type Display } from 'electron'
import { join } from 'path'

import { ipcChannels } from '../../preload/channels'
import {
  getBreakWindowFullscreenOptions,
  isBreakWindowCoveringDisplay
} from './break-window-policy'
import {
  beginControlWindowBreakPresentation,
  endControlWindowBreakPresentation,
  getControlWindowSizingOptions,
  hideControlWindowToTray,
  isControlWindowHiddenForBreak
} from './control-window-policy'

type WindowManagerOptions = {
  rendererUrl?: string
}

export class WindowManager {
  readonly #rendererUrl: string | undefined
  readonly #breakWindows = new Map<number, BrowserWindow>()
  readonly #readyRendererIds = new Set<number>()
  #controlWindow: BrowserWindow | undefined
  #quitting = false
  #breakActive = false
  #restoreControlAfterBreak = false

  constructor({ rendererUrl }: WindowManagerOptions) {
    this.#rendererUrl = rendererUrl
    screen.on('display-added', () => this.#reconcileBreakWindows())
    screen.on('display-removed', () => this.#reconcileBreakWindows())
    screen.on('display-metrics-changed', () => this.#reconcileBreakWindows())
  }

  createControlWindow(show = true): BrowserWindow {
    if (this.#controlWindow && !this.#controlWindow.isDestroyed()) {
      if (show) this.showControlWindow()
      return this.#controlWindow
    }

    const window = new BrowserWindow({
      width: 1160,
      height: 760,
      minWidth: 900,
      minHeight: 620,
      ...getControlWindowSizingOptions(),
      show: false,
      title: 'Restora',
      titleBarStyle: 'hiddenInset',
      backgroundColor: '#f7f8f5',
      webPreferences: {
        preload: join(__dirname, '../preload/control.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    })

    window.on('ready-to-show', () => {
      if (process.env.NODE_ENV === 'development') console.info('[restora:window] ready-to-show')
      if (show) {
        window.show()
        app.focus({ steal: true })
        window.focus()
      }
      if (process.env.NODE_ENV === 'development') {
        console.info(
          `[restora:window] visible=${window.isVisible()} focused=${window.isFocused()} bounds=${JSON.stringify(window.getBounds())}`
        )
      }
    })
    window.webContents.on('did-finish-load', () => {
      if (process.env.NODE_ENV === 'development') console.info('[restora:window] did-finish-load')
    })
    window.webContents.on('did-fail-load', (_event, code) => {
      console.error(`[restora:window] RENDERER_LOAD_FAILED code=${code}`)
    })
    window.webContents.on('console-message', (details) => {
      if (details.level === 'error') console.error('[restora:renderer] RENDERER_CONSOLE_ERROR')
    })
    window.on('close', (event) => {
      if (!this.#quitting) {
        event.preventDefault()
        hideControlWindowToTray(window)
      }
    })
    const controlSenderId = window.webContents.id
    window.on('closed', () => this.#readyRendererIds.delete(controlSenderId))
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    this.#loadRenderer(window, 'control.html')
    this.#controlWindow = window
    return window
  }

  showControlWindow(): void {
    const window = this.createControlWindow(false)
    if (window.isMinimized()) window.restore()
    window.show()
    window.focus()
  }

  async waitForControlReady(timeoutMs = 10_000): Promise<void> {
    const window = this.createControlWindow(false)
    await this.#waitUntil(
      () => this.#readyRendererIds.has(window.webContents.id),
      timeoutMs,
      'CONTROL_RENDERER_NOT_READY'
    )
  }

  async waitForBreakWindowsReady(timeoutMs = 10_000): Promise<void> {
    const displays = new Map(screen.getAllDisplays().map((display) => [display.id, display]))

    try {
      await this.#waitUntil(
        () =>
          isControlWindowHiddenForBreak(this.#controlWindow, this.#restoreControlAfterBreak) &&
          this.#breakWindows.size === displays.size &&
          [...this.#breakWindows].every(([displayId, window]) => {
            const display = displays.get(displayId)
            return (
              Boolean(display) &&
              this.#readyRendererIds.has(window.webContents.id) &&
              isBreakWindowCoveringDisplay(window, display!.bounds, process.platform)
            )
          }),
        timeoutMs,
        'BREAK_WINDOWS_NOT_READY'
      )
    } catch (error) {
      const state = {
        control: {
          restoreExpected: this.#restoreControlAfterBreak,
          visible: this.#controlWindow?.isVisible()
        },
        displays: [...this.#breakWindows].map(([displayId, window]) => ({
          bounds: window.getBounds(),
          contentBounds: window.getContentBounds(),
          displayId,
          fullscreen: window.isFullScreen(),
          rendererReady: this.#readyRendererIds.has(window.webContents.id),
          simpleFullscreen: window.isSimpleFullScreen(),
          targetBounds: displays.get(displayId)?.bounds,
          visible: window.isVisible()
        }))
      }
      console.error(`[restora:break-window] COVERAGE_FAILED ${JSON.stringify(state)}`)
      throw error
    }
  }

  markRendererReady(senderId: number): void {
    if (this.isAllowedSender(senderId, 'any')) this.#readyRendererIds.add(senderId)
  }

  syncSnapshot(snapshot: AppSnapshot): void {
    this.#broadcast(snapshot)
    if (snapshot.phase === 'breaking') {
      if (!this.#breakActive) {
        this.#restoreControlAfterBreak = beginControlWindowBreakPresentation(this.#controlWindow)
      }
      this.#breakActive = true
      this.#reconcileBreakWindows()
    } else {
      const wasBreakActive = this.#breakActive
      this.#breakActive = false
      this.closeBreakWindows()
      if (wasBreakActive) {
        endControlWindowBreakPresentation(this.#controlWindow, this.#restoreControlAfterBreak)
        this.#restoreControlAfterBreak = false
      }
    }
  }

  showActiveSurface(snapshot: AppSnapshot): void {
    if (snapshot.phase === 'breaking') {
      this.#breakActive = true
      this.#reconcileBreakWindows()
      this.#breakWindows.values().next().value?.focus()
    } else {
      this.showControlWindow()
    }
  }

  isAllowedSender(senderId: number, role: 'control' | 'break' | 'any'): boolean {
    const isControl = this.#controlWindow?.webContents.id === senderId
    const isBreak = [...this.#breakWindows.values()].some(
      (window) => window.webContents.id === senderId
    )
    return role === 'control' ? isControl : role === 'break' ? isBreak : isControl || isBreak
  }

  closeBreakWindows(): void {
    for (const window of this.#breakWindows.values()) {
      window.destroy()
    }
    this.#breakWindows.clear()
  }

  prepareToQuit(): void {
    this.#quitting = true
    this.closeBreakWindows()
    this.#controlWindow?.destroy()
  }

  #reconcileBreakWindows(): void {
    if (!this.#breakActive) return
    const displays = screen.getAllDisplays()
    const ids = new Set(displays.map((display) => display.id))

    for (const [displayId, window] of this.#breakWindows) {
      if (!ids.has(displayId)) {
        window.destroy()
        this.#breakWindows.delete(displayId)
      }
    }

    for (const display of displays) this.#ensureBreakWindow(display)
  }

  #ensureBreakWindow(display: Display): void {
    const existing = this.#breakWindows.get(display.id)
    if (existing && !existing.isDestroyed()) {
      existing.setBounds(display.bounds)
      return
    }

    const window = new BrowserWindow({
      ...display.bounds,
      ...getBreakWindowFullscreenOptions(process.platform),
      frame: false,
      show: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      backgroundColor: '#f7f8f5',
      webPreferences: {
        preload: join(__dirname, '../preload/break.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    })
    window.setAlwaysOnTop(true, 'screen-saver')
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
    if (process.platform === 'darwin') {
      window.setSimpleFullScreen(true)
    } else {
      window.setFullScreen(true)
    }
    window.on('ready-to-show', () => window.show())
    const breakSenderId = window.webContents.id
    window.on('closed', () => this.#readyRendererIds.delete(breakSenderId))
    window.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) void shell.openExternal(url)
      return { action: 'deny' }
    })
    this.#loadRenderer(window, 'break.html')
    this.#breakWindows.set(display.id, window)
  }

  #broadcast(snapshot: AppSnapshot): void {
    const windows = [this.#controlWindow, ...this.#breakWindows.values()]
    for (const window of windows) {
      if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
        window.webContents.send(ipcChannels.snapshotChanged, snapshot)
      }
    }
  }

  #loadRenderer(window: BrowserWindow, page: 'control.html' | 'break.html'): void {
    if (this.#rendererUrl) {
      void window.loadURL(`${this.#rendererUrl}/${page}`)
    } else {
      void window.loadFile(join(__dirname, `../renderer/${page}`))
    }
  }

  async #waitUntil(predicate: () => boolean, timeoutMs: number, errorCode: string): Promise<void> {
    const startedAt = Date.now()
    while (!predicate()) {
      if (Date.now() - startedAt >= timeoutMs) throw new Error(errorCode)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }
}
