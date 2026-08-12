// @vitest-environment jsdom

import type { AppSnapshot, BreakRendererApi } from '@restora/shared-types'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BreakApp } from './break-app'

const snapshot: AppSnapshot = {
  version: 1,
  phase: 'breaking',
  activityState: 'idle',
  workProgressMs: 45 * 60_000,
  workRemainingMs: 0,
  breakRemainingMs: 4 * 60_000,
  breakDurationMs: 5 * 60_000,
  breakSource: 'prompted',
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
    onboardingCompleted: true
  },
  today: {
    activeWorkMs: 45 * 60_000,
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
    databaseSizeBytes: 1024
  }
}

describe('BreakApp', () => {
  const skipBreak = vi.fn<BreakRendererApi['skipBreak']>()

  beforeEach(() => {
    skipBreak.mockResolvedValue({ ok: true })
    window.restoraBreak = {
      ready: vi.fn(),
      getAppSnapshot: vi.fn().mockResolvedValue(snapshot),
      onAppSnapshotChanged: vi.fn().mockReturnValue(() => undefined),
      skipBreak
    }
  })

  it('requires deliberate confirmation before skipping into the next cycle', async () => {
    const user = userEvent.setup()
    render(<BreakApp />)

    await screen.findByRole('heading', { name: '该休息一下了' })
    expect(screen.getByText('04:00')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '跳过本次休息' }))
    expect(skipBreak).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '确认跳过' }))

    expect(skipBreak).toHaveBeenCalledOnce()
  })
})
