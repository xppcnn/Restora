import {
  persistedBehaviorEventSchema,
  type PersistedBehaviorEventContract,
  type PresentationProjection,
  type RestRecord,
  type TodaySummary
} from '@restora/shared-types'

import type { PersistedBehaviorEvent } from '../persistence/restora-database'

const BUCKET_MS = 15 * 60_000
const BUCKET_COUNT = 96

export const createEmptyTodaySummary = (): TodaySummary => ({
  activeWorkMs: 0,
  completedGuidedRestMs: 0,
  naturalRestMs: 0,
  completedGuidedBreakCount: 0,
  interruptedPromptedBreakCount: 0,
  skippedPromptedBreakCount: 0,
  activityBuckets: Array.from({ length: BUCKET_COUNT }, (_, index) => ({
    startMinute: index * 15,
    interactiveRatio: null,
    guidedRestRatio: 0,
    naturalRestRatio: 0,
    pausedRatio: 0,
    confidence: null
  }))
})

const confidenceValue = { high: 1, medium: 0.75, low: 0.5 } as const

const parsePersistedEvent = (
  rawEvent: PersistedBehaviorEvent
): ReturnType<typeof persistedBehaviorEventSchema.safeParse> => {
  const parsed = persistedBehaviorEventSchema.safeParse(rawEvent)
  if (parsed.success || rawEvent.type !== 'activity_segment_recorded') return parsed
  if (!rawEvent.payload || typeof rawEvent.payload !== 'object') return parsed

  const payload = rawEvent.payload as Record<string, unknown>
  if (typeof payload.startedAtMs !== 'number' || typeof payload.endedAtMs !== 'number') {
    return parsed
  }

  return persistedBehaviorEventSchema.safeParse({
    ...rawEvent,
    payload: {
      ...payload,
      startedAtMs: Math.round(payload.startedAtMs),
      endedAtMs: Math.round(payload.endedAtMs)
    }
  })
}

export const rebuildPresentationProjection = (
  rawEvents: PersistedBehaviorEvent[],
  localDate: string
): PresentationProjection => {
  const [year, month, day] = localDate.split('-').map(Number)
  const dayStartMs = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1).getTime()
  const dayEndMs = new Date(year ?? 0, (month ?? 1) - 1, (day ?? 1) + 1).getTime()
  const today = createEmptyTodaySummary()
  const observed = Array<number>(BUCKET_COUNT).fill(0)
  const interactive = Array<number>(BUCKET_COUNT).fill(0)
  const guided = Array<number>(BUCKET_COUNT).fill(0)
  const natural = Array<number>(BUCKET_COUNT).fill(0)
  const paused = Array<number>(BUCKET_COUNT).fill(0)
  const confidenceWeighted = Array<number>(BUCKET_COUNT).fill(0)
  const recentRestRecords: RestRecord[] = []
  let activeBreak: { eventId: string; source: 'prompted' | 'user_initiated' } | undefined
  let pausedAtMs: number | undefined

  const addInterval = (
    category: 'observed' | 'interactive' | 'guided' | 'natural' | 'paused',
    startedAtMs: number,
    endedAtMs: number,
    confidence = 0
  ): number => {
    let cursor = Math.max(dayStartMs, startedAtMs)
    const end = Math.min(dayEndMs, endedAtMs)
    let includedMs = 0
    while (cursor < end) {
      const index = Math.min(BUCKET_COUNT - 1, Math.floor((cursor - dayStartMs) / BUCKET_MS))
      const segmentEnd = Math.min(end, dayStartMs + (index + 1) * BUCKET_MS)
      const durationMs = segmentEnd - cursor
      includedMs += durationMs
      if (category === 'interactive') {
        observed[index] += durationMs
        interactive[index] += durationMs
        confidenceWeighted[index] += durationMs * confidence
      } else if (category === 'observed') {
        observed[index] += durationMs
        confidenceWeighted[index] += durationMs * confidence
      } else if (category === 'guided') guided[index] += durationMs
      else if (category === 'natural') natural[index] += durationMs
      else paused[index] += durationMs
      cursor = segmentEnd
    }
    return includedMs
  }

  const finishGuidedBreak = (
    event: Extract<
      PersistedBehaviorEventContract,
      { type: 'guided_break_completed' | 'guided_break_interrupted' | 'guided_break_skipped' }
    >
  ): void => {
    if (!activeBreak) return
    const completed = event.type === 'guided_break_completed'
    const attemptDurationMs = completed ? event.payload.durationMs : event.payload.attemptDurationMs
    const startedAtMs = Math.max(0, event.occurredAtMs - attemptDurationMs)
    if (completed) {
      const includedMs = addInterval('guided', startedAtMs, event.occurredAtMs)
      today.completedGuidedRestMs += includedMs
      if (includedMs > 0) today.completedGuidedBreakCount += 1
    } else if (
      event.payload.source === 'prompted' &&
      event.occurredAtMs >= dayStartMs &&
      event.occurredAtMs < dayEndMs
    ) {
      if (event.type === 'guided_break_interrupted') today.interruptedPromptedBreakCount += 1
      else today.skippedPromptedBreakCount += 1
    }
    recentRestRecords.unshift({
      id: activeBreak.eventId,
      startedAtMs,
      endedAtMs: event.occurredAtMs,
      outcome: completed
        ? 'completed'
        : event.type === 'guided_break_interrupted'
          ? 'interrupted'
          : 'skipped',
      source: activeBreak.source,
      restDurationMs: completed ? event.payload.durationMs : 0,
      attemptDurationMs
    })
    activeBreak = undefined
  }

  const events = [...rawEvents].sort((left, right) => left.sequence - right.sequence)
  for (const rawEvent of events) {
    const parsed = parsePersistedEvent(rawEvent)
    if (!parsed.success) continue
    const event = parsed.data
    if (event.type === 'activity_segment_recorded') {
      const payload = event.payload
      const category =
        payload.state === 'interactive_active' || payload.state === 'passive_inferred'
          ? 'interactive'
          : payload.state === 'unknown'
            ? undefined
            : 'observed'
      const includedMs = category
        ? addInterval(
            category,
            payload.startedAtMs,
            payload.endedAtMs,
            confidenceValue[payload.confidence]
          )
        : 0
      if (payload.durationMs > 0) {
        today.activeWorkMs += payload.activeWorkMs * (includedMs / payload.durationMs)
      }
    } else if (event.type === 'guided_break_started') {
      activeBreak = { eventId: event.eventId, source: event.payload.source }
    } else if (
      event.type === 'guided_break_completed' ||
      event.type === 'guided_break_interrupted' ||
      event.type === 'guided_break_skipped'
    ) {
      finishGuidedBreak(event)
    } else if (event.type === 'natural_break_detected') {
      const startedAtMs = Math.max(0, event.occurredAtMs - event.payload.durationMs)
      const includedMs = addInterval('natural', startedAtMs, event.occurredAtMs)
      today.naturalRestMs += includedMs
      recentRestRecords.unshift({
        id: event.eventId,
        startedAtMs,
        endedAtMs: event.occurredAtMs,
        outcome: 'natural',
        source: null,
        restDurationMs: event.payload.durationMs,
        attemptDurationMs: event.payload.durationMs
      })
    } else if (event.type === 'natural_break_duration_finalized') {
      const recordIndex = recentRestRecords.findIndex(
        (record) => record.id === event.payload.naturalBreakId && record.outcome === 'natural'
      )
      const record = recentRestRecords[recordIndex]
      if (record) {
        const durationMs = Math.max(record.restDurationMs, event.payload.durationMs)
        const additionalDurationMs = durationMs - record.restDurationMs
        today.naturalRestMs += addInterval(
          'natural',
          event.occurredAtMs - additionalDurationMs,
          event.occurredAtMs
        )
        recentRestRecords[recordIndex] = {
          ...record,
          startedAtMs: Math.max(0, event.occurredAtMs - durationMs),
          endedAtMs: event.occurredAtMs,
          restDurationMs: durationMs,
          attemptDurationMs: durationMs
        }
      }
    } else if (event.type === 'pause_started') {
      pausedAtMs = event.occurredAtMs
    } else if (event.type === 'pause_ended' && pausedAtMs !== undefined) {
      addInterval(
        'paused',
        Math.min(pausedAtMs, event.occurredAtMs),
        Math.max(pausedAtMs, event.occurredAtMs)
      )
      pausedAtMs = undefined
    }
  }

  for (let index = 0; index < BUCKET_COUNT; index += 1) {
    today.activityBuckets[index] = {
      startMinute: index * 15,
      interactiveRatio: observed[index] === 0 ? null : Math.min(1, interactive[index] / BUCKET_MS),
      guidedRestRatio: Math.min(1, guided[index] / BUCKET_MS),
      naturalRestRatio: Math.min(1, natural[index] / BUCKET_MS),
      pausedRatio: Math.min(1, paused[index] / BUCKET_MS),
      confidence: observed[index] === 0 ? null : confidenceWeighted[index] / observed[index]
    }
  }

  return { localDate, today, recentRestRecords: recentRestRecords.slice(0, 50) }
}
