import type { AppSnapshot, BreakRendererApi } from '@restora/shared-types'
import { contextBridge, ipcRenderer } from 'electron'

const channels = {
  rendererReady: 'restora:renderer:ready',
  getSnapshot: 'restora:snapshot:get',
  snapshotChanged: 'restora:snapshot:changed',
  skipBreak: 'restora:break:skip'
} as const

const api: BreakRendererApi = {
  ready: () => ipcRenderer.send(channels.rendererReady),
  getAppSnapshot: () => ipcRenderer.invoke(channels.getSnapshot),
  onAppSnapshotChanged: (listener: (snapshot: AppSnapshot) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, snapshot: AppSnapshot): void =>
      listener(snapshot)
    ipcRenderer.on(channels.snapshotChanged, handler)
    return () => ipcRenderer.removeListener(channels.snapshotChanged, handler)
  },
  skipBreak: () => ipcRenderer.invoke(channels.skipBreak)
}

contextBridge.exposeInMainWorld('restoraBreak', api)
