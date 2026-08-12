export const ipcChannels = {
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
