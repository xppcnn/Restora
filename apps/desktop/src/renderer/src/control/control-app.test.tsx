// @vitest-environment jsdom

import type { AppSnapshot, RestoraRendererApi } from '@restora/shared-types'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ControlApp } from './control-app'

const snapshot: AppSnapshot = {
  version: 1,
  phase: 'idle',
  activityState: 'unknown',
  workProgressMs: 0,
  workRemainingMs: 45 * 60_000,
  settings: {
    restPolicy: {
      workDurationSeconds: 45 * 60,
      breakDurationSeconds: 5 * 60,
      timingMode: 'smart',
      reminderMode: 'normal',
      idleThresholdSeconds: 3 * 60,
      gracePeriodSeconds: 90
    },
    theme: 'system',
    launchAtLogin: true,
    onboardingCompleted: false
  },
  today: {
    activeWorkMs: 0,
    completedGuidedRestMs: 0,
    naturalRestMs: 0,
    completedGuidedBreakCount: 0,
    interruptedPromptedBreakCount: 0,
    skippedPromptedBreakCount: 0,
    activityBuckets: Array.from({ length: 96 }, (_, index) => ({
      startMinute: index * 15,
      interactiveRatio: null,
      guidedRestRatio: 0,
      naturalRestRatio: 0,
      pausedRatio: 0,
      confidence: null
    }))
  },
  recentRestRecords: [],
  system: {
    notificationAuthorization: 'unknown',
    launchAtLoginRequested: true,
    launchAtLoginEnabled: true,
    databaseSizeBytes: 0
  }
}

describe('ControlApp onboarding', () => {
  const updateSettings = vi.fn<RestoraRendererApi['updateSettings']>()

  beforeEach(() => {
    updateSettings.mockResolvedValue({ ok: true })
    window.restora = {
      ready: vi.fn(),
      getAppSnapshot: vi.fn().mockResolvedValue(snapshot),
      onAppSnapshotChanged: vi.fn().mockReturnValue(() => undefined),
      updateSettings,
      pause: vi.fn().mockResolvedValue({ ok: true }),
      resume: vi.fn().mockResolvedValue({ ok: true }),
      startBreak: vi.fn().mockResolvedValue({ ok: true }),
      skipBreak: vi.fn().mockResolvedValue({ ok: true }),
      clearHistory: vi.fn().mockResolvedValue({ ok: true }),
      resetApplication: vi.fn().mockResolvedValue({ ok: true }),
      openNotificationSettings: vi.fn().mockResolvedValue({ ok: true })
    }
  })

  it('submits the chosen first-run settings through the typed renderer API', async () => {
    const user = userEvent.setup()
    render(<ControlApp />)

    await screen.findByRole('heading', { name: 'Restora' })
    await user.click(screen.getByRole('button', { name: '25 分钟' }))
    await user.click(screen.getByRole('button', { name: '开始使用' }))

    expect(updateSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        onboardingCompleted: true,
        launchAtLogin: true,
        restPolicy: expect.objectContaining({ workDurationSeconds: 25 * 60 })
      })
    )
  })

  it('accepts a custom work duration during first-run setup', async () => {
    const user = userEvent.setup()
    render(<ControlApp />)

    const input = await screen.findByRole('spinbutton', { name: '自定义工作时长' })
    await user.tripleClick(input)
    await user.keyboard('37')
    await user.click(screen.getByRole('button', { name: '开始使用' }))

    expect(updateSettings).toHaveBeenLastCalledWith(
      expect.objectContaining({
        restPolicy: expect.objectContaining({ workDurationSeconds: 37 * 60 })
      })
    )
  })
})
