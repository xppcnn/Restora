import type { AppSnapshot, RestoraRendererApi, UpdateSettingsInput } from '@restora/shared-types'
import { contextBridge, ipcRenderer } from 'electron'

const channels = {
  rendererReady: 'restora:renderer:ready',
  getSnapshot: 'restora:snapshot:get',
  snapshotChanged: 'restora:snapshot:changed',
  updateSettings: 'restora:settings:update',
  pause: 'restora:pause',
  resume: 'restora:resume',
  startBreak: 'restora:break:start',
  skipBreak: 'restora:break:skip',
  clearHistory: 'restora:history:clear',
  resetApplication: 'restora:application:reset',
  openNotificationSettings: 'restora:notifications:open-settings'
} as const

const api: RestoraRendererApi = {
  ready: () => ipcRenderer.send(channels.rendererReady),
  getAppSnapshot: () => ipcRenderer.invoke(channels.getSnapshot),
  onAppSnapshotChanged: (listener: (snapshot: AppSnapshot) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, snapshot: AppSnapshot): void =>
      listener(snapshot)
    ipcRenderer.on(channels.snapshotChanged, handler)
    return () => ipcRenderer.removeListener(channels.snapshotChanged, handler)
  },
  updateSettings: (input: UpdateSettingsInput) =>
    ipcRenderer.invoke(channels.updateSettings, input),
  pause: () => ipcRenderer.invoke(channels.pause),
  resume: () => ipcRenderer.invoke(channels.resume),
  startBreak: () => ipcRenderer.invoke(channels.startBreak),
  skipBreak: () => ipcRenderer.invoke(channels.skipBreak),
  clearHistory: () => ipcRenderer.invoke(channels.clearHistory),
  resetApplication: () => ipcRenderer.invoke(channels.resetApplication),
  openNotificationSettings: () => ipcRenderer.invoke(channels.openNotificationSettings)
}

contextBridge.exposeInMainWorld('restora', api)
