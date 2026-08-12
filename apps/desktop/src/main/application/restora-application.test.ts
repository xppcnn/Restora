import { defaultRestPolicy } from '@restora/domain'
import type { AppSettings } from '@restora/shared-types'
import { describe, expect, it } from 'vitest'

import { RestoraApplication, type AppClock, type EventSink } from './restora-application'

class FakeClock implements AppClock {
  epochMs = 1_700_000_000_000
  monotonicMs = 0

  nowEpochMs(): number {
    return this.epochMs
  }

  nowMonotonicMs(): number {
    return this.monotonicMs
  }
}

describe('RestoraApplication', () => {
  it('uses monotonic elapsed time for work while timestamping facts with the wall clock', () => {
    const clock = new FakeClock()
    const persisted: Parameters<EventSink['append']>[0][] = []
    const settings: AppSettings = {
      restPolicy: { ...defaultRestPolicy, workDurationSeconds: 60 },
      theme: 'system',
      launchAtLogin: true,
      onboardingCompleted: true
    }
    const application = new RestoraApplication({
      clock,
      eventSink: { append: (event) => persisted.push(event) },
      idGenerator: () => 'c501b024-2c6a-44ff-a8fa-f3b69dfdf9dd',
      settings
    })

    clock.monotonicMs += 30_000
    clock.epochMs += 24 * 60 * 60_000
    application.observe('interactive_active')

    expect(application.getSnapshot()).toMatchObject({
      phase: 'working',
      workProgressMs: 30_000,
      workRemainingMs: 30_000
    })
    expect(persisted.map((event) => event.type)).toEqual([
      'activity_state_changed',
      'work_cycle_started'
    ])
    expect(persisted[1]).toMatchObject({
      eventId: 'c501b024-2c6a-44ff-a8fa-f3b69dfdf9dd',
      type: 'work_cycle_started',
      occurredAtMs: clock.epochMs,
      schemaVersion: 1
    })
  })

  it('persists normalized transitions and provenance-aware segments instead of polling events', () => {
    const clock = new FakeClock()
    const persisted: Parameters<EventSink['append']>[0][] = []
    const application = new RestoraApplication({
      clock,
      eventSink: { append: (event) => persisted.push(event) },
      idGenerator: () => 'c501b024-2c6a-44ff-a8fa-f3b69dfdf9dd',
      settings: {
        restPolicy: defaultRestPolicy,
        theme: 'system',
        launchAtLogin: false,
        onboardingCompleted: true
      }
    })

    clock.monotonicMs += 1_000
    clock.epochMs += 1_000
    application.observe('interactive_active')
    clock.monotonicMs += 1_000
    clock.epochMs += 1_000
    application.observe('interactive_active')

    expect(persisted.filter((event) => event.type === 'activity_state_changed')).toHaveLength(1)
    expect(persisted.filter((event) => event.type === 'activity_segment_recorded')).toHaveLength(0)

    clock.monotonicMs += 1_000
    clock.epochMs += 1_000
    application.observe('idle', {
      source: 'system_idle',
      confidence: 'high',
      effectiveAtMs: clock.epochMs - 500
    })

    expect(persisted.find((event) => event.type === 'activity_segment_recorded')).toMatchObject({
      payload: {
        state: 'interactive_active',
        source: 'system_idle',
        confidence: 'high',
        durationMs: 2_000,
        activeWorkMs: 2_000
      }
    })
    expect(persisted.at(-1)).toMatchObject({
      type: 'activity_state_changed',
      payload: { from: 'interactive_active', to: 'idle', effectiveAtMs: clock.epochMs - 500 }
    })
  })
})
