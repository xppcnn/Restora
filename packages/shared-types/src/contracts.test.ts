import { describe, expect, it } from 'vitest'

import { persistedBehaviorEventSchema, restPolicySchema } from './contracts'

describe('restPolicySchema', () => {
  it('accepts a valid policy and rejects invalid duration or unknown fields', () => {
    const policy = {
      workDurationSeconds: 45 * 60,
      breakDurationSeconds: 5 * 60,
      timingMode: 'smart',
      reminderMode: 'normal',
      idleThresholdSeconds: 3 * 60,
      gracePeriodSeconds: 90
    }

    expect(restPolicySchema.parse(policy)).toEqual(policy)
    expect(() => restPolicySchema.parse({ ...policy, breakDurationSeconds: -1 })).toThrow()
    expect(() => restPolicySchema.parse({ ...policy, hiddenField: true })).toThrow()
  })
})

describe('persistedBehaviorEventSchema', () => {
  it('accepts provenance metadata and rejects activity content fields', () => {
    const segment = {
      sequence: 1,
      eventId: '1d164177-d1db-456a-86db-e9906da264f2',
      type: 'activity_segment_recorded',
      occurredAtMs: 1_700_000_001_000,
      schemaVersion: 1,
      payload: {
        state: 'interactive_active',
        source: 'system_idle',
        confidence: 'high',
        startedAtMs: 1_700_000_000_000,
        endedAtMs: 1_700_000_001_000,
        durationMs: 1_000,
        activeWorkMs: 1_000
      }
    }

    expect(persistedBehaviorEventSchema.parse(segment)).toEqual(segment)
    expect(
      persistedBehaviorEventSchema.safeParse({
        ...segment,
        payload: { ...segment.payload, keyValue: 'secret' }
      }).success
    ).toBe(false)
  })
})
