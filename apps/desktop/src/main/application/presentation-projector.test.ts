import type { PersistedBehaviorEvent } from '../persistence/restora-database'
import { describe, expect, it } from 'vitest'

import { rebuildPresentationProjection } from './presentation-projector'

const id = (suffix: string): string => `00000000-0000-4000-8000-${suffix.padStart(12, '0')}`

const event = (
  sequence: number,
  type: string,
  occurredAtMs: number,
  payload: unknown
): PersistedBehaviorEvent => ({
  sequence,
  eventId: id(String(sequence)),
  type,
  occurredAtMs,
  schemaVersion: 1,
  payload
})

describe('rebuildPresentationProjection', () => {
  it('rebuilds provenance-aware activity and splits a segment at local midnight', () => {
    const midnight = new Date(2026, 7, 13, 0, 0, 0, 0).getTime()
    const projection = rebuildPresentationProjection(
      [
        event(1, 'activity_segment_recorded', midnight + 5 * 60_000, {
          state: 'interactive_active',
          source: 'system_idle',
          confidence: 'high',
          startedAtMs: midnight - 5 * 60_000,
          endedAtMs: midnight + 5 * 60_000,
          durationMs: 10 * 60_000,
          activeWorkMs: 10 * 60_000
        })
      ],
      '2026-08-13'
    )

    expect(projection.today.activeWorkMs).toBe(5 * 60_000)
    expect(projection.today.activityBuckets[0]).toMatchObject({
      interactiveRatio: 5 / 15,
      confidence: 1
    })
  })

  it('rebuilds legacy activity segments with fractional persisted timestamps', () => {
    const startedAt = new Date(2026, 7, 13, 12, 0, 0, 0).getTime()
    const durationMs = 60_000.25
    const projection = rebuildPresentationProjection(
      [
        event(1, 'activity_segment_recorded', startedAt + Math.ceil(durationMs), {
          state: 'interactive_active',
          source: 'system_idle',
          confidence: 'high',
          startedAtMs: startedAt + 0.25,
          endedAtMs: startedAt + Math.ceil(durationMs),
          durationMs,
          activeWorkMs: durationMs
        })
      ],
      '2026-08-13'
    )

    expect(projection.today.activeWorkMs).toBeCloseTo(Math.ceil(durationMs))
    expect(projection.today.activityBuckets[48]).toMatchObject({
      interactiveRatio: Math.ceil(durationMs) / (15 * 60_000),
      confidence: 1
    })
  })

  it('uses sequence order and keeps prompted outcomes distinct when wall time moves backward', () => {
    const startedAt = new Date(2026, 7, 13, 12, 0, 0, 0).getTime()
    const completedAt = startedAt - 60_000
    const projection = rebuildPresentationProjection(
      [
        event(1, 'guided_break_started', startedAt, { source: 'prompted' }),
        event(2, 'guided_break_completed', completedAt, {
          source: 'prompted',
          durationMs: 5 * 60_000
        }),
        event(3, 'guided_break_started', completedAt - 1_000, { source: 'prompted' }),
        event(4, 'guided_break_skipped', completedAt - 2_000, {
          source: 'prompted',
          attemptDurationMs: 30_000
        })
      ],
      '2026-08-13'
    )

    expect(projection.today).toMatchObject({
      completedGuidedRestMs: 5 * 60_000,
      completedGuidedBreakCount: 1,
      skippedPromptedBreakCount: 1
    })
    expect(projection.recentRestRecords.map((record) => record.outcome)).toEqual([
      'skipped',
      'completed'
    ])
  })

  it('rebuilds one natural-break record with the finalized actual duration', () => {
    const startedAt = new Date(2026, 7, 13, 12, 0, 0, 0).getTime()
    const detectedAt = startedAt + 5 * 60_000
    const endedAt = startedAt + 12 * 60_000
    const naturalBreakId = id('1')
    const projection = rebuildPresentationProjection(
      [
        event(1, 'natural_break_detected', detectedAt, { durationMs: 5 * 60_000 }),
        event(2, 'natural_break_duration_finalized', endedAt, {
          naturalBreakId,
          durationMs: 12 * 60_000
        })
      ],
      '2026-08-13'
    )

    expect(projection.today.naturalRestMs).toBe(12 * 60_000)
    expect(projection.recentRestRecords).toEqual([
      {
        id: naturalBreakId,
        startedAtMs: startedAt,
        endedAtMs: endedAt,
        outcome: 'natural',
        source: null,
        restDurationMs: 12 * 60_000,
        attemptDurationMs: 12 * 60_000
      }
    ])
  })

  it('rejects malformed or unknown event payloads without partially projecting them', () => {
    const midday = new Date(2026, 7, 13, 12, 0, 0, 0).getTime()
    const projection = rebuildPresentationProjection(
      [
        event(1, 'activity_segment_recorded', midday, {
          state: 'interactive_active',
          source: 'system_idle',
          confidence: 'high',
          startedAtMs: midday - 1_000,
          endedAtMs: midday,
          durationMs: -1,
          activeWorkMs: 1_000
        }),
        event(2, 'future_event', midday, { durationMs: 999_999 })
      ],
      '2026-08-13'
    )

    expect(projection.today.activeWorkMs).toBe(0)
    expect(
      projection.today.activityBuckets.every((bucket) => bucket.interactiveRatio === null)
    ).toBe(true)
  })
})
