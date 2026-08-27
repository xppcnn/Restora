import {
  createRestoraMachine,
  type ActivityState,
  type BreakSource,
  type RestoraDomainEvent,
  type RestoraMachine,
  type RestoraPersistedState
} from '@restora/domain'
import type {
  ActivityConfidence,
  ActivitySource,
  AppSettings,
  AppSnapshot,
  PresentationProjection,
  RestRecord,
  UpdateSettingsInput
} from '@restora/shared-types'

import { createEmptyTodaySummary } from './presentation-projector'

export type AppClock = {
  nowEpochMs(): number
  nowMonotonicMs(): number
}

export type EventToPersist = {
  eventId: string
  type: string
  occurredAtMs: number
  schemaVersion: number
  payload: unknown
}

export type EventSink = {
  append(event: EventToPersist): void
}

type RestoraApplicationOptions = {
  clock: AppClock
  eventSink: EventSink
  idGenerator: () => string
  settings: AppSettings
  runtimeState?: RestoraPersistedState
  initialProjection?: PresentationProjection
}

type SnapshotListener = (snapshot: AppSnapshot) => void
type SystemStatus = AppSnapshot['system']

type ActivityMetadata = {
  source: ActivitySource
  confidence: ActivityConfidence
  effectiveAtMs?: number
}

type ActivitySegment = {
  state: ActivityState
  source: ActivitySource
  confidence: ActivityConfidence
  durationMs: number
  activeWorkMs: number
}

export class RestoraApplication {
  readonly #clock: AppClock
  readonly #eventSink: EventSink
  readonly #idGenerator: () => string
  readonly #machine: RestoraMachine
  readonly #listeners = new Set<SnapshotListener>()
  #settings: AppSettings
  #lastMonotonicMs: number
  #activityState: ActivityState = 'unknown'
  #activitySegment: ActivitySegment | undefined
  #localDate: string
  #today = createEmptyTodaySummary()
  readonly #bucketObservedMs = Array<number>(96).fill(0)
  readonly #bucketInteractiveMs = Array<number>(96).fill(0)
  readonly #bucketGuidedRestMs = Array<number>(96).fill(0)
  readonly #bucketNaturalRestMs = Array<number>(96).fill(0)
  readonly #bucketPausedMs = Array<number>(96).fill(0)
  #recentRestRecords: RestRecord[] = []
  #systemStatus: SystemStatus
  #activeBreak: { id: string; source: BreakSource; startedAtMs: number } | undefined
  #activeNaturalBreak: { id: string; recordedDurationMs: number } | undefined
  #pausedAtMs: number | undefined

  constructor({
    clock,
    eventSink,
    idGenerator,
    settings,
    runtimeState,
    initialProjection
  }: RestoraApplicationOptions) {
    this.#clock = clock
    this.#eventSink = eventSink
    this.#idGenerator = idGenerator
    this.#settings = settings
    this.#machine = createRestoraMachine(settings.restPolicy, runtimeState)
    this.#lastMonotonicMs = clock.nowMonotonicMs()
    this.#localDate = initialProjection?.localDate ?? this.#formatLocalDate(clock.nowEpochMs())
    if (initialProjection) {
      this.#today = initialProjection.today
      this.#recentRestRecords = initialProjection.recentRestRecords
      initialProjection.today.activityBuckets.forEach((bucket, index) => {
        const bucketMs = 15 * 60_000
        this.#bucketObservedMs[index] = bucket.interactiveRatio === null ? 0 : bucketMs
        this.#bucketInteractiveMs[index] = (bucket.interactiveRatio ?? 0) * bucketMs
        this.#bucketGuidedRestMs[index] = bucket.guidedRestRatio * bucketMs
        this.#bucketNaturalRestMs[index] = bucket.naturalRestRatio * bucketMs
        this.#bucketPausedMs[index] = bucket.pausedRatio * bucketMs
      })
    }
    this.#systemStatus = {
      notificationAuthorization: 'unknown',
      launchAtLoginRequested: settings.launchAtLogin,
      launchAtLoginEnabled: false,
      databaseSizeBytes: 0
    }
  }

  observe(
    activityState: ActivityState,
    metadata: ActivityMetadata = {
      source:
        activityState === 'locked' || activityState === 'suspended'
          ? 'system_session'
          : 'system_idle',
      confidence: 'high'
    }
  ): void {
    const monotonicNow = this.#clock.nowMonotonicMs()
    const durationMs = Math.max(0, monotonicNow - this.#lastMonotonicMs)
    this.#lastMonotonicMs = monotonicNow
    this.#observeDuration(activityState, durationMs, metadata)
  }

  observeLifecycleInterval(activityState: 'locked' | 'suspended', durationMs: number): void {
    this.#lastMonotonicMs = this.#clock.nowMonotonicMs()
    this.#observeDuration(activityState, Math.max(0, durationMs), {
      source: 'system_session',
      confidence: 'high'
    })
  }

  #observeDuration(
    activityState: ActivityState,
    durationMs: number,
    metadata: ActivityMetadata
  ): void {
    if (this.#machine.getSnapshot().phase === 'paused') {
      return
    }
    const observedAtMs = this.#clock.nowEpochMs()
    this.#ensureCurrentDay(observedAtMs)
    if (activityState !== this.#activityState) {
      const previousState = this.#activityState
      this.#closeActivitySegment(observedAtMs - durationMs)
      this.#activityState = activityState
      this.#appendEvent('activity_state_changed', {
        from: previousState,
        to: activityState,
        source: metadata.source,
        confidence: metadata.confidence,
        observedAtMs,
        effectiveAtMs: metadata.effectiveAtMs ?? observedAtMs
      })
      this.#activitySegment = {
        state: activityState,
        source: metadata.source,
        confidence: metadata.confidence,
        durationMs: 0,
        activeWorkMs: 0
      }
    } else if (!this.#activitySegment) {
      this.#activitySegment = {
        state: activityState,
        source: metadata.source,
        confidence: metadata.confidence,
        durationMs: 0,
        activeWorkMs: 0
      }
    }
    const { activeWorkMs } = this.#machine.elapse({ activity: activityState, durationMs })
    this.#today.activeWorkMs +=
      durationMs === 0
        ? 0
        : activeWorkMs * (this.#durationInCurrentDay(durationMs, observedAtMs) / durationMs)
    if (this.#activitySegment) {
      this.#activitySegment.durationMs += durationMs
      this.#activitySegment.activeWorkMs += activeWorkMs
    }

    if (activityState !== 'unknown') {
      this.#recordBucket(
        activityState === 'interactive_active' || activityState === 'passive_inferred'
          ? 'interactive'
          : 'observed',
        durationMs,
        observedAtMs
      )
    }

    this.#flushDomainEvents()
    this.#publish()
  }

  pause(): boolean {
    const changed = this.#machine.pause()
    if (changed) {
      const nowMs = this.#clock.nowEpochMs()
      this.#ensureCurrentDay(nowMs)
      this.#closeActivitySegment(nowMs)
      this.#activityState = 'unknown'
      this.#pausedAtMs = nowMs
      this.#flushDomainEvents()
      this.#publish()
    }
    return changed
  }

  resume(): boolean {
    const changed = this.#machine.resume()
    if (changed) {
      this.#ensureCurrentDay(this.#clock.nowEpochMs())
      if (this.#pausedAtMs !== undefined) {
        this.#recordBucket(
          'paused',
          this.#clock.nowEpochMs() - this.#pausedAtMs,
          this.#clock.nowEpochMs()
        )
      }
      this.#pausedAtMs = undefined
      this.#activityState = 'unknown'
      this.#activitySegment = undefined
      this.#lastMonotonicMs = this.#clock.nowMonotonicMs()
      this.#flushDomainEvents()
      this.#publish()
    }
    return changed
  }

  startBreak(source: BreakSource = 'user_initiated'): boolean {
    const changed = this.#machine.startGuidedBreak(source)
    if (changed) {
      this.#flushDomainEvents()
      this.#publish()
    }
    return changed
  }

  interruptBreak(): boolean {
    const changed = this.#machine.interruptBreak()
    if (changed) {
      this.#flushDomainEvents()
      this.#publish()
    }
    return changed
  }

  skipBreak(): boolean {
    const changed = this.#machine.skipBreak()
    if (changed) {
      this.#flushDomainEvents()
      this.#publish()
    }
    return changed
  }

  updateSettings(input: UpdateSettingsInput): void {
    this.#settings = {
      ...this.#settings,
      ...input,
      restPolicy: input.restPolicy ?? this.#settings.restPolicy
    }
    this.#machine.updatePolicy(this.#settings.restPolicy)
    this.#systemStatus = {
      ...this.#systemStatus,
      launchAtLoginRequested: this.#settings.launchAtLogin
    }
    this.#publish()
  }

  clearHistory(): void {
    this.#today = createEmptyTodaySummary()
    this.#bucketObservedMs.fill(0)
    this.#bucketInteractiveMs.fill(0)
    this.#bucketGuidedRestMs.fill(0)
    this.#bucketNaturalRestMs.fill(0)
    this.#bucketPausedMs.fill(0)
    this.#recentRestRecords = []
    this.#activityState = 'unknown'
    this.#activitySegment = undefined
    this.#activeNaturalBreak = undefined
    this.#publish()
  }

  stopObserving(): void {
    this.#closeActivitySegment(this.#clock.nowEpochMs())
    this.#activityState = 'unknown'
  }

  setSystemStatus(status: Partial<SystemStatus>): void {
    this.#systemStatus = { ...this.#systemStatus, ...status }
    this.#publish()
  }

  subscribe(listener: SnapshotListener): () => void {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  getSnapshot(): AppSnapshot {
    const machine = this.#machine.getSnapshot()
    return {
      version: 1,
      phase: machine.phase,
      activityState: this.#activityState,
      workProgressMs: machine.workProgressMs,
      workRemainingMs: machine.workRemainingMs,
      ...(machine.graceRemainingMs === undefined
        ? {}
        : { graceRemainingMs: machine.graceRemainingMs }),
      ...(machine.breakRemainingMs === undefined
        ? {}
        : { breakRemainingMs: machine.breakRemainingMs }),
      ...(machine.breakDurationMs === undefined
        ? {}
        : { breakDurationMs: machine.breakDurationMs }),
      ...(machine.breakSource === undefined ? {} : { breakSource: machine.breakSource }),
      settings: this.#settings,
      today: this.#today,
      recentRestRecords: this.#recentRestRecords,
      system: this.#systemStatus
    }
  }

  exportRuntimeState(): RestoraPersistedState {
    return this.#machine.exportState()
  }

  exportProjection(localDate: string): PresentationProjection {
    return {
      localDate,
      today: this.#today,
      recentRestRecords: this.#recentRestRecords
    }
  }

  #flushDomainEvents(): void {
    const occurredAtMs = this.#clock.nowEpochMs()
    this.#ensureCurrentDay(occurredAtMs)
    for (const event of this.#machine.drainEvents()) {
      const eventId = this.#idGenerator()
      if (event.type === 'natural_break_duration_finalized') {
        const naturalBreakId = this.#activeNaturalBreak?.id
        this.#applySummaryEvent(event, occurredAtMs, eventId)
        if (naturalBreakId) {
          this.#appendEvent(
            event.type,
            { naturalBreakId, durationMs: event.durationMs },
            occurredAtMs,
            eventId
          )
        }
        continue
      }
      this.#applySummaryEvent(event, occurredAtMs, eventId)
      const { type, ...payload } = event
      this.#appendEvent(type, payload, occurredAtMs, eventId)
    }
  }

  #appendEvent(
    type: string,
    payload: unknown,
    occurredAtMs = this.#clock.nowEpochMs(),
    eventId = this.#idGenerator()
  ): void {
    this.#eventSink.append({
      eventId,
      type,
      occurredAtMs,
      schemaVersion: 1,
      payload
    })
  }

  #closeActivitySegment(endedAtMs: number): void {
    const segment = this.#activitySegment
    if (!segment || segment.durationMs <= 0) {
      this.#activitySegment = undefined
      return
    }
    const safeEndMs = Math.max(0, Math.round(endedAtMs))
    this.#appendEvent(
      'activity_segment_recorded',
      {
        state: segment.state,
        source: segment.source,
        confidence: segment.confidence,
        startedAtMs: Math.max(0, Math.round(safeEndMs - segment.durationMs)),
        endedAtMs: safeEndMs,
        durationMs: segment.durationMs,
        activeWorkMs: segment.activeWorkMs
      },
      safeEndMs
    )
    this.#activitySegment = undefined
  }

  #applySummaryEvent(event: RestoraDomainEvent, occurredAtMs: number, eventId: string): void {
    if (event.type === 'guided_break_started') {
      this.#activeBreak = {
        id: eventId,
        source: event.source,
        startedAtMs: occurredAtMs
      }
      return
    }

    if (event.type === 'natural_break_detected') {
      this.#activeNaturalBreak = { id: eventId, recordedDurationMs: event.durationMs }
      this.#today.naturalRestMs += this.#recordBucket('natural', event.durationMs, occurredAtMs)
      const record: RestRecord = {
        id: eventId,
        startedAtMs: Math.max(0, occurredAtMs - event.durationMs),
        endedAtMs: occurredAtMs,
        outcome: 'natural',
        source: null,
        restDurationMs: event.durationMs,
        attemptDurationMs: event.durationMs
      }
      this.#recentRestRecords = [record, ...this.#recentRestRecords].slice(0, 50)
      return
    }

    if (event.type === 'natural_break_duration_finalized') {
      const activeNaturalBreak = this.#activeNaturalBreak
      if (!activeNaturalBreak) return
      const durationMs = Math.max(activeNaturalBreak.recordedDurationMs, event.durationMs)
      const additionalDurationMs = durationMs - activeNaturalBreak.recordedDurationMs
      this.#today.naturalRestMs += this.#recordBucket('natural', additionalDurationMs, occurredAtMs)
      this.#recentRestRecords = this.#recentRestRecords.map((record) =>
        record.id === activeNaturalBreak.id
          ? {
              ...record,
              startedAtMs: Math.max(0, occurredAtMs - durationMs),
              endedAtMs: occurredAtMs,
              restDurationMs: durationMs,
              attemptDurationMs: durationMs
            }
          : record
      )
      this.#activeNaturalBreak = undefined
      return
    }

    if (!this.#activeBreak) {
      return
    }

    if (event.type === 'guided_break_completed') {
      const includedMs = this.#recordBucket('guided', event.durationMs, occurredAtMs)
      this.#today.completedGuidedRestMs += includedMs
      if (includedMs > 0) this.#today.completedGuidedBreakCount += 1
      this.#finishBreakRecord('completed', event.durationMs, event.durationMs, occurredAtMs)
    } else if (event.type === 'guided_break_interrupted') {
      if (event.source === 'prompted') this.#today.interruptedPromptedBreakCount += 1
      this.#finishBreakRecord('interrupted', 0, event.attemptDurationMs, occurredAtMs)
    } else if (event.type === 'guided_break_skipped') {
      if (event.source === 'prompted') this.#today.skippedPromptedBreakCount += 1
      this.#finishBreakRecord('skipped', 0, event.attemptDurationMs, occurredAtMs)
    }
  }

  #finishBreakRecord(
    outcome: 'completed' | 'interrupted' | 'skipped',
    restDurationMs: number,
    attemptDurationMs: number,
    endedAtMs: number
  ): void {
    if (!this.#activeBreak) return
    this.#recentRestRecords = [
      {
        id: this.#activeBreak.id,
        startedAtMs: this.#activeBreak.startedAtMs,
        endedAtMs,
        outcome,
        source: this.#activeBreak.source,
        restDurationMs,
        attemptDurationMs
      },
      ...this.#recentRestRecords
    ].slice(0, 50)
    this.#activeBreak = undefined
  }

  #publish(): void {
    const snapshot = this.getSnapshot()
    for (const listener of this.#listeners) listener(snapshot)
  }

  #recordBucket(
    category: 'observed' | 'interactive' | 'guided' | 'natural' | 'paused',
    durationMs: number,
    endedAtMs: number
  ): number {
    if (durationMs <= 0) return 0
    this.#ensureCurrentDay(endedAtMs)
    const end = new Date(endedAtMs)
    const dayStart = new Date(end)
    dayStart.setHours(0, 0, 0, 0)
    const dayStartMs = dayStart.getTime()
    const dayEndMs = dayStartMs + 24 * 60 * 60_000
    let cursor = Math.max(dayStartMs, endedAtMs - durationMs)
    const cappedEnd = Math.min(dayEndMs, endedAtMs)
    let includedMs = 0

    while (cursor < cappedEnd) {
      const index = Math.min(95, Math.floor((cursor - dayStartMs) / (15 * 60_000)))
      const bucketEnd = dayStartMs + (index + 1) * 15 * 60_000
      const segmentMs = Math.min(cappedEnd, bucketEnd) - cursor
      includedMs += segmentMs
      if (category === 'interactive') {
        this.#bucketObservedMs[index] += segmentMs
        this.#bucketInteractiveMs[index] += segmentMs
      } else if (category === 'observed') {
        this.#bucketObservedMs[index] += segmentMs
      } else if (category === 'guided') {
        this.#bucketGuidedRestMs[index] += segmentMs
      } else if (category === 'natural') {
        this.#bucketNaturalRestMs[index] += segmentMs
      } else {
        this.#bucketPausedMs[index] += segmentMs
      }
      this.#syncBucket(index)
      cursor += segmentMs
    }
    return includedMs
  }

  #durationInCurrentDay(durationMs: number, endedAtMs: number): number {
    const end = new Date(endedAtMs)
    const dayStart = new Date(end)
    dayStart.setHours(0, 0, 0, 0)
    return Math.max(0, Math.min(durationMs, endedAtMs - dayStart.getTime()))
  }

  #ensureCurrentDay(epochMs: number): void {
    const localDate = this.#formatLocalDate(epochMs)
    if (localDate === this.#localDate) return
    this.#localDate = localDate
    this.#today = createEmptyTodaySummary()
    this.#bucketObservedMs.fill(0)
    this.#bucketInteractiveMs.fill(0)
    this.#bucketGuidedRestMs.fill(0)
    this.#bucketNaturalRestMs.fill(0)
    this.#bucketPausedMs.fill(0)
  }

  #formatLocalDate(epochMs: number): string {
    const date = new Date(epochMs)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  #syncBucket(index: number): void {
    const bucketMs = 15 * 60_000
    const observedMs = this.#bucketObservedMs[index] ?? 0
    this.#today.activityBuckets[index] = {
      startMinute: index * 15,
      interactiveRatio:
        observedMs === 0 ? null : Math.min(1, (this.#bucketInteractiveMs[index] ?? 0) / bucketMs),
      guidedRestRatio: Math.min(1, (this.#bucketGuidedRestMs[index] ?? 0) / bucketMs),
      naturalRestRatio: Math.min(1, (this.#bucketNaturalRestMs[index] ?? 0) / bucketMs),
      pausedRatio: Math.min(1, (this.#bucketPausedMs[index] ?? 0) / bucketMs),
      confidence: observedMs === 0 ? null : 0.75
    }
  }
}
