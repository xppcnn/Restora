import { describe, expect, it } from 'vitest'

import { classifyActivityState } from './activity-state-classifier'

describe('classifyActivityState', () => {
  it('uses the configured idle threshold during a work cycle', () => {
    expect(
      classifyActivityState({
        phase: 'working',
        locked: false,
        idleSeconds: 3,
        idleThresholdSeconds: 180
      })
    ).toBe('interactive_active')
  })

  it('uses recent input evidence rather than the work idle threshold during a break', () => {
    expect(
      classifyActivityState({
        phase: 'breaking',
        locked: false,
        idleSeconds: 2,
        idleThresholdSeconds: 180
      })
    ).toBe('interactive_active')
    expect(
      classifyActivityState({
        phase: 'breaking',
        locked: false,
        idleSeconds: 3,
        idleThresholdSeconds: 180
      })
    ).toBe('idle')
  })

  it('treats a locked session as locked in every phase', () => {
    expect(
      classifyActivityState({
        phase: 'breaking',
        locked: true,
        idleSeconds: 0,
        idleThresholdSeconds: 180
      })
    ).toBe('locked')
  })
})
