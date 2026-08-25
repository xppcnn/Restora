import { randomUUID } from 'crypto'
import Database from 'better-sqlite3'
import {
  app,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  powerMonitor,
  shell,
  Tray,
  type IpcMainInvokeEvent
} from 'electron'
import { existsSync, statSync, unlinkSync } from 'fs'
import { join, resolve } from 'path'
import { is } from '@electron-toolkit/utils'
import {
  appSettingsSchema,
  runtimeCheckpointSchema,
  type OperationResult,
  updateSettingsInputSchema
} from '@restora/shared-types'

import iconPath from '../../resources/icon.png?asset'
import { RestoraApplication } from './application/restora-application'
import { defaultAppSettings } from './application/default-settings'
import { rebuildPresentationProjection } from './application/presentation-projector'
import { classifyActivityState } from './activity/activity-state-classifier'
import { LocalDiagnostics } from './diagnostics/local-diagnostics'
import { RestoraDatabase } from './persistence/restora-database'
import { backupBeforeMigration } from './persistence/migration-backup'
import { ipcChannels } from '../preload/channels'
import { WindowManager } from './windows/window-manager'

const APP_ID = 'com.weiliangxu.restora'
const SETTINGS_KEY = 'app_settings'
const RUNTIME_KEY = 'application_runtime'
const PROJECTION_KEY = 'presentation_projection'
const smokeMode = process.argv.includes('--restora-smoke')
const smokeUserData = process.argv
  .find((argument) => argument.startsWith('--restora-smoke-user-data='))
  ?.slice('--restora-smoke-user-data='.length)
if (smokeUserData) app.setPath('userData', resolve(smokeUserData))
const debugStartup = (step: string): void => {
  if (is.dev) console.info(`[restora:startup] ${step}`)
}

debugStartup('module-loaded')
if (!app.requestSingleInstanceLock()) {
  debugStartup('single-instance-lock-denied')
  app.quit()
} else {
  debugStartup('single-instance-lock-acquired')
  void start()
}

async function start(): Promise<void> {
  debugStartup('waiting-for-ready')
  await app.whenReady()
  debugStartup('ready')
  app.setAppUserModelId(APP_ID)

  let database: RestoraDatabase | undefined
  let windows: WindowManager | undefined
  let tray: Tray | undefined
  let activityTimer: NodeJS.Timeout | undefined
  let checkpointTimer: NodeJS.Timeout | undefined
  let diagnostics: LocalDiagnostics | undefined
  let quitting = false
  const databasePath = join(app.getPath('userData'), 'restora.sqlite')

  try {
    diagnostics = new LocalDiagnostics(join(app.getPath('userData'), 'diagnostics'))
    diagnostics.info('APP_STARTED', { version: app.getVersion(), smokeMode })
    const existedWithData = existsSync(databasePath) && statSync(databasePath).size > 0
    const sqlite = new Database(databasePath)
    debugStartup('database-opened')
    await backupBeforeMigration(sqlite, databasePath, existedWithData)
    database = new RestoraDatabase(sqlite)
    database.migrate()
    diagnostics.info('DATABASE_READY', { schemaVersion: 1 })

    const storedSettings = appSettingsSchema.safeParse(database.getSetting(SETTINGS_KEY))
    const settings = storedSettings.success ? storedSettings.data : defaultAppSettings
    const checkpoint = runtimeCheckpointSchema.safeParse(database.getRuntimeState(RUNTIME_KEY))
    const localDate = formatLocalDate(new Date())
    const nowMs = Date.now()
    const naturalBreakThresholdMs =
      (settings.restPolicy.idleThresholdSeconds + settings.restPolicy.breakDurationSeconds) * 1_000
    const runtimeState =
      checkpoint.success &&
      (checkpoint.data.state.paused || nowMs - checkpoint.data.savedAtMs < naturalBreakThresholdMs)
        ? checkpoint.data.state
        : undefined
    const application = new RestoraApplication({
      clock: {
        nowEpochMs: () => Date.now(),
        nowMonotonicMs: () => performance.now()
      },
      eventSink: { append: (event) => database?.appendEvent(event) },
      idGenerator: randomUUID,
      settings,
      ...(runtimeState ? { runtimeState } : {}),
      initialProjection: rebuildPresentationProjection(database.listEventsAfter(0), localDate)
    })

    const windowManager = new WindowManager({
      ...(is.dev && process.env['ELECTRON_RENDERER_URL']
        ? { rendererUrl: process.env['ELECTRON_RENDERER_URL'] }
        : {})
    })
    windows = windowManager
    debugStartup('window-manager-created')
    registerIpc(application, database, windowManager)

    const loginLaunch = process.argv.includes('--login-item')
    windowManager.createControlWindow(!loginLaunch && !smokeMode)
    debugStartup(`control-window-created show=${String(!loginLaunch && !smokeMode)}`)

    let previousPhase = application.getSnapshot().phase
    application.subscribe((snapshot) => {
      windowManager.syncSnapshot(snapshot)
      if (previousPhase !== 'break_required' && snapshot.phase === 'break_required') {
        showBreakNotification(application)
      }
      previousPhase = snapshot.phase
      if (tray) tray.setContextMenu(createTrayMenu(application, windowManager, () => requestQuit()))
      updateTrayTitle(tray, snapshot.workRemainingMs, snapshot.phase)
    })

    const persistRuntime = (): void => {
      const savedAtMs = Date.now()
      database?.setRuntimeState(
        RUNTIME_KEY,
        { savedAtMs, state: application.exportRuntimeState() },
        savedAtMs
      )
      database?.setProjectionCheckpoint(
        PROJECTION_KEY,
        database.getLastEventSequence(),
        1,
        application.exportProjection(formatLocalDate(new Date(savedAtMs))),
        savedAtMs
      )
    }
    checkpointTimer = setInterval(persistRuntime, 30_000)

    refreshSystemStatus(application, databasePath)

    tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 18, height: 18 }))
    tray.setToolTip('Restora')
    tray.on('click', () => {
      refreshSystemStatus(application)
      windowManager.showActiveSurface(application.getSnapshot())
    })
    tray.setContextMenu(createTrayMenu(application, windowManager, () => requestQuit()))

    let locked = false
    let suspendedAtMs: number | undefined
    powerMonitor.on('lock-screen', () => {
      locked = true
      application.observe('locked')
    })
    powerMonitor.on('unlock-screen', () => {
      locked = false
      application.observe('interactive_active')
    })
    powerMonitor.on('suspend', () => {
      suspendedAtMs = Date.now()
      application.observe('suspended')
    })
    powerMonitor.on('resume', () => {
      if (suspendedAtMs !== undefined) {
        application.observeLifecycleInterval('suspended', Date.now() - suspendedAtMs)
      }
      suspendedAtMs = undefined
      application.observe(locked ? 'locked' : 'unknown')
    })

    activityTimer = setInterval(() => {
      const snapshot = application.getSnapshot()
      if (snapshot.phase === 'paused') return
      const idleSeconds = powerMonitor.getSystemIdleTime()
      const observedAtMs = Date.now()
      const state = classifyActivityState({
        phase: snapshot.phase,
        locked,
        idleSeconds,
        idleThresholdSeconds: snapshot.settings.restPolicy.idleThresholdSeconds
      })
      application.observe(state, {
        source: locked ? 'system_session' : 'system_idle',
        confidence: 'high',
        effectiveAtMs:
          state === 'idle'
            ? observedAtMs -
              Math.max(0, idleSeconds - snapshot.settings.restPolicy.idleThresholdSeconds) * 1_000
            : observedAtMs
      })
    }, 1_000)

    app.on('second-instance', () => {
      refreshSystemStatus(application)
      windowManager.showActiveSurface(application.getSnapshot())
    })
    app.on('activate', () => {
      refreshSystemStatus(application)
      windowManager.showControlWindow()
    })
    app.on('before-quit', () => {
      quitting = true
      if (activityTimer) clearInterval(activityTimer)
      if (checkpointTimer) clearInterval(checkpointTimer)
      if (application.getSnapshot().phase === 'breaking') application.interruptBreak()
      application.stopObserving()
      persistRuntime()
      diagnostics?.info('APP_STOPPED')
      windowManager.prepareToQuit()
      database?.close()
    })

    if (smokeMode) {
      await windowManager.waitForControlReady()
      console.info('RESTORA_SMOKE_STEP CONTROL_READY')
      const controlWindow = windowManager.createControlWindow(false)
      controlWindow.show()
      app.focus({ steal: true })
      controlWindow.focus()
      const fullscreenStartedAt = Date.now()
      let lastFullscreenRequestAt = 0
      while (!controlWindow.isFullScreen()) {
        const now = Date.now()
        if (now - fullscreenStartedAt >= 10_000) {
          throw new Error('SMOKE_CONTROL_FULLSCREEN_TIMEOUT')
        }
        if (now - lastFullscreenRequestAt >= 1_000) {
          controlWindow.setFullScreen(true)
          lastFullscreenRequestAt = now
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      console.info('RESTORA_SMOKE_STEP CONTROL_FULLSCREEN')
      if (!application.startBreak('user_initiated')) throw new Error('SMOKE_BREAK_START_FAILED')
      await windowManager.waitForBreakWindowsReady()
      console.info('RESTORA_SMOKE_STEP BREAK_WINDOWS_READY')
      if (controlWindow.isVisible()) throw new Error('SMOKE_CONTROL_NOT_HIDDEN_DURING_BREAK')
      if (!application.skipBreak()) throw new Error('SMOKE_BREAK_SKIP_FAILED')
      if (!controlWindow.isVisible() || !controlWindow.isFullScreen()) {
        throw new Error('SMOKE_CONTROL_FULLSCREEN_NOT_RESTORED')
      }
      console.info('RESTORA_SMOKE_STEP CONTROL_FULLSCREEN_RESTORED')
      const leftFullScreen = new Promise<void>((resolve) =>
        controlWindow.once('leave-full-screen', resolve)
      )
      const hidden = new Promise<void>((resolve) => controlWindow.once('hide', resolve))
      controlWindow.close()
      await Promise.all([leftFullScreen, hidden])
      console.info('RESTORA_SMOKE_STEP CONTROL_HIDDEN_AFTER_FULLSCREEN_EXIT')
      if (controlWindow.isVisible() || controlWindow.isFullScreen()) {
        throw new Error(
          `SMOKE_CONTROL_FULLSCREEN_CLOSE_FAILED visible=${String(controlWindow.isVisible())} fullscreen=${String(controlWindow.isFullScreen())}`
        )
      }
      console.info('RESTORA_SMOKE_OK')
      requestQuit()
    }

    function requestQuit(): void {
      if (quitting) return
      quitting = true
      app.quit()
    }
  } catch (error) {
    debugStartup(
      `failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`
    )
    if (activityTimer) clearInterval(activityTimer)
    if (checkpointTimer) clearInterval(checkpointTimer)
    windows?.prepareToQuit()
    database?.close()
    const detail = error instanceof Error ? error.message : 'UNKNOWN_STARTUP_ERROR'
    diagnostics?.error('STARTUP_FAILED', { message: detail })
    if (smokeMode) {
      console.error(`RESTORA_SMOKE_FAILED ${detail}`)
      app.exit(1)
      return
    }
    const result = await dialog.showMessageBox({
      type: 'error',
      title: 'Restora 无法启动',
      message: '本地数据库初始化失败，Restora 尚未启动计时或活动检测。',
      detail,
      buttons: ['重试', '打开数据目录', '重置应用', '退出'],
      defaultId: 0,
      cancelId: 3
    })
    if (result.response === 0) {
      app.relaunch()
    } else if (result.response === 1) {
      await shell.openPath(app.getPath('userData'))
    } else if (result.response === 2) {
      const confirmation = await dialog.showMessageBox({
        type: 'warning',
        title: '确认重置 Restora',
        message: '永久删除本地历史与设置？',
        detail: '此操作无法撤销。迁移备份不会自动恢复。',
        buttons: ['取消', '永久重置'],
        defaultId: 0,
        cancelId: 0
      })
      if (confirmation.response === 1) {
        for (const path of [databasePath, `${databasePath}-wal`, `${databasePath}-shm`]) {
          if (existsSync(path)) unlinkSync(path)
        }
        configureLoginItem(false)
        app.relaunch()
        app.exit(0)
        return
      }
    }
    app.exit(result.response === 0 ? 0 : 1)
  }
}

function registerIpc(
  application: RestoraApplication,
  database: RestoraDatabase,
  windows: WindowManager
): void {
  const success = (): OperationResult => ({ ok: true })
  const invalidState = (): OperationResult => ({ ok: false, code: 'INVALID_STATE' })
  const validateSender = (event: IpcMainInvokeEvent, role: 'control' | 'break' | 'any'): void => {
    if (!windows.isAllowedSender(event.sender.id, role)) throw new Error('INVALID_IPC_SENDER')
  }

  ipcMain.on(ipcChannels.rendererReady, (event) => {
    if (!windows.isAllowedSender(event.sender.id, 'any')) return
    windows.markRendererReady(event.sender.id)
  })

  ipcMain.handle(ipcChannels.getSnapshot, (event) => {
    validateSender(event, 'any')
    return application.getSnapshot()
  })
  ipcMain.handle(ipcChannels.updateSettings, (event, input: unknown): OperationResult => {
    validateSender(event, 'control')
    const parsed = updateSettingsInputSchema.safeParse(input)
    if (!parsed.success) return { ok: false, code: 'INVALID_INPUT' }
    application.updateSettings(parsed.data)
    const settings = application.getSnapshot().settings
    database.setSetting(SETTINGS_KEY, settings, Date.now())
    const shouldConfigureLoginItem =
      settings.onboardingCompleted &&
      (parsed.data.launchAtLogin !== undefined || parsed.data.onboardingCompleted === true)
    const loginItemUpdated = shouldConfigureLoginItem
      ? configureLoginItem(settings.launchAtLogin)
      : true
    refreshSystemStatus(application)
    return loginItemUpdated ? success() : { ok: false, code: 'PLATFORM_ERROR' }
  })
  ipcMain.handle(ipcChannels.pause, (event): OperationResult => {
    validateSender(event, 'control')
    return application.pause() ? success() : invalidState()
  })
  ipcMain.handle(ipcChannels.resume, (event): OperationResult => {
    validateSender(event, 'control')
    return application.resume() ? success() : invalidState()
  })
  ipcMain.handle(ipcChannels.startBreak, (event): OperationResult => {
    validateSender(event, 'control')
    const source =
      application.getSnapshot().phase === 'break_required' ? 'prompted' : 'user_initiated'
    return application.startBreak(source) ? success() : invalidState()
  })
  ipcMain.handle(ipcChannels.skipBreak, (event): OperationResult => {
    validateSender(event, 'break')
    return application.skipBreak() ? success() : invalidState()
  })
  ipcMain.handle(ipcChannels.clearHistory, async (event): Promise<OperationResult> => {
    validateSender(event, 'control')
    const answer = await dialog.showMessageBox({
      type: 'warning',
      message: '清除全部休息与活动历史？',
      detail: '设置会被保留，此操作无法撤销。',
      buttons: ['取消', '清除历史'],
      cancelId: 0,
      defaultId: 0
    })
    if (answer.response !== 1) return invalidState()
    database.clearHistory()
    application.clearHistory()
    return success()
  })
  ipcMain.handle(ipcChannels.resetApplication, async (event): Promise<OperationResult> => {
    validateSender(event, 'control')
    const answer = await dialog.showMessageBox({
      type: 'warning',
      message: '重置 Restora？',
      detail: '历史与设置都会永久删除，应用将返回首次设置。',
      buttons: ['取消', '重置应用'],
      cancelId: 0,
      defaultId: 0
    })
    if (answer.response !== 1) return invalidState()
    database.resetApplication()
    configureLoginItem(false)
    app.relaunch()
    app.quit()
    return success()
  })
  ipcMain.handle(ipcChannels.openNotificationSettings, async (event): Promise<OperationResult> => {
    validateSender(event, 'control')
    await shell.openExternal('x-apple.systempreferences:com.apple.preference.notifications')
    return success()
  })
}

function configureLoginItem(openAtLogin: boolean): boolean {
  try {
    app.setLoginItemSettings({
      openAtLogin,
      openAsHidden: true,
      args: ['--login-item']
    })
    return true
  } catch {
    return false
  }
}

function refreshSystemStatus(application: RestoraApplication, databasePath?: string): void {
  const login = app.getLoginItemSettings()
  application.setSystemStatus({
    notificationAuthorization: Notification.isSupported() ? 'unknown' : 'unavailable',
    launchAtLoginEnabled: login.openAtLogin,
    ...(databasePath && existsSync(databasePath)
      ? { databaseSizeBytes: statSync(databasePath).size }
      : {})
  })
}

function showBreakNotification(application: RestoraApplication): void {
  if (!Notification.isSupported()) return
  const notification = new Notification({
    title: '该休息一下了',
    body: '完成手头这一小步，然后让眼睛和身体休息几分钟。',
    silent: false
  })
  notification.on('click', () => application.startBreak('prompted'))
  notification.show()
}

function createTrayMenu(
  application: RestoraApplication,
  windows: WindowManager,
  requestQuit: () => void
): Menu {
  const snapshot = application.getSnapshot()
  return Menu.buildFromTemplate([
    {
      label: formatTrayStatus(snapshot.workRemainingMs, snapshot.phase),
      enabled: false
    },
    { type: 'separator' },
    {
      label: '立即休息',
      enabled: snapshot.phase !== 'breaking' && snapshot.phase !== 'paused',
      click: () => application.startBreak('user_initiated')
    },
    snapshot.phase === 'paused'
      ? { label: '恢复 Restora', click: () => application.resume() }
      : {
          label: '暂停 Restora',
          enabled: snapshot.phase !== 'breaking',
          click: () => application.pause()
        },
    { type: 'separator' },
    { label: '打开 Restora', click: () => windows.showControlWindow() },
    { type: 'separator' },
    { label: '退出', click: requestQuit }
  ])
}

function updateTrayTitle(tray: Tray | undefined, remainingMs: number, phase: string): void {
  if (!tray) return
  tray.setToolTip(`Restora · ${formatTrayStatus(remainingMs, phase)}`)
}

function formatTrayStatus(remainingMs: number, phase: string): string {
  if (phase === 'paused') return '已暂停'
  if (phase === 'breaking') return '休息中'
  if (phase === 'break_required') return '该休息了'
  return `距离休息 ${Math.max(0, Math.ceil(remainingMs / 60_000))} 分钟`
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
