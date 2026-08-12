export type TimingMode = 'smart' | 'timer'
export type ReminderMode = 'normal' | 'strict'

export type ActivityState =
  | 'interactive_active'
  | 'passive_inferred'
  | 'idle'
  | 'locked'
  | 'suspended'
  | 'unknown'

export type RestPolicy = {
  workDurationSeconds: number
  breakDurationSeconds: number
  timingMode: TimingMode
  reminderMode: ReminderMode
  idleThresholdSeconds: number
  gracePeriodSeconds: number
}

export const defaultRestPolicy: RestPolicy = {
  workDurationSeconds: 45 * 60,
  breakDurationSeconds: 5 * 60,
  timingMode: 'smart',
  reminderMode: 'normal',
  idleThresholdSeconds: 3 * 60,
  gracePeriodSeconds: 90
}

export type BreakSource = 'prompted' | 'user_initiated'
export type RestoraPhase = 'idle' | 'working' | 'break_required' | 'breaking' | 'paused'

export type RestoraSnapshot = {
  phase: RestoraPhase
  workProgressMs: number
  workRemainingMs: number
  graceRemainingMs?: number
  breakRemainingMs?: number
  breakDurationMs?: number
  breakSource?: BreakSource
}

export type RestoraPersistedState = {
  schemaVersion: 1
  workProgressMs: number
  cyclePolicy: RestPolicy
  paused: boolean
  resumablePhase: 'idle' | 'working' | 'break_required'
}

export type RestoraDomainEvent =
  | { type: 'work_cycle_started' | 'break_required' | 'pause_started' | 'pause_ended' }
  | { type: 'guided_break_started'; source: BreakSource }
  | { type: 'guided_break_completed'; source: BreakSource; durationMs: number }
  | { type: 'guided_break_interrupted'; source: BreakSource; attemptDurationMs: number }
  | { type: 'guided_break_skipped'; source: BreakSource; attemptDurationMs: number }
  | { type: 'natural_break_detected'; durationMs: number }

type ElapseInput = {
  activity: ActivityState
  durationMs: number
}

export type ElapseResult = {
  activeWorkMs: number
}

export type RestoraMachine = {
  drainEvents(): RestoraDomainEvent[]
  elapse(input: ElapseInput): ElapseResult
  exportState(): RestoraPersistedState
  getSnapshot(): RestoraSnapshot
  pause(): boolean
  resume(): boolean
  skipBreak(): boolean
  startGuidedBreak(source: BreakSource): boolean
  updatePolicy(policy: RestPolicy): void
}

const countsAsWork = (mode: TimingMode, activity: ActivityState): boolean => {
  if (mode === 'timer') {
    return activity !== 'locked' && activity !== 'suspended' && activity !== 'unknown'
  }

  return activity === 'interactive_active' || activity === 'passive_inferred'
}

export const createRestoraMachine = (
  policy: RestPolicy,
  restoredState?: RestoraPersistedState
): RestoraMachine => {
  let currentPolicy = policy
  let cyclePolicy = restoredState?.cyclePolicy ?? policy
  const restoredProgressMs = Math.min(
    cyclePolicy.workDurationSeconds * 1_000,
    Math.max(0, restoredState?.workProgressMs ?? 0)
  )
  let phase: RestoraPhase = restoredState?.paused
    ? 'paused'
    : (restoredState?.resumablePhase ?? (restoredProgressMs > 0 ? 'working' : 'idle'))
  let workProgressMs = restoredProgressMs
  let cycleStarted = restoredProgressMs > 0
  let graceRemainingMs = cyclePolicy.gracePeriodSeconds * 1_000
  let breakRemainingMs: number | undefined
  let breakSource: BreakSource | undefined
  let activeBreakDurationMs: number | undefined
  let breakActivityEvidenceMs = 0
  let naturalBreakCandidateMs = 0
  let naturalBreakSatisfied = false
  let phaseBeforePause: Exclude<RestoraPhase, 'paused'> =
    restoredState?.resumablePhase ?? (restoredProgressMs > 0 ? 'working' : 'idle')
  let pendingEvents: RestoraDomainEvent[] = []

  const startBreak = (source: BreakSource): void => {
    const breakPolicy = source === 'user_initiated' ? currentPolicy : cyclePolicy
    phase = 'breaking'
    breakSource = source
    activeBreakDurationMs = breakPolicy.breakDurationSeconds * 1_000
    breakRemainingMs = activeBreakDurationMs
    breakActivityEvidenceMs = 0
    naturalBreakCandidateMs = 0
    naturalBreakSatisfied = false
    pendingEvents.push({ type: 'guided_break_started', source })
  }

  const startNextCycle = (): void => {
    cyclePolicy = currentPolicy
    phase = 'working'
    workProgressMs = 0
    cycleStarted = true
    graceRemainingMs = cyclePolicy.gracePeriodSeconds * 1_000
    breakRemainingMs = undefined
    breakSource = undefined
    activeBreakDurationMs = undefined
    breakActivityEvidenceMs = 0
    pendingEvents.push({ type: 'work_cycle_started' })
  }

  return {
    elapse({ activity, durationMs }) {
      if (durationMs < 0 || !Number.isFinite(durationMs)) {
        throw new RangeError('durationMs must be a finite non-negative number')
      }

      if (phase === 'paused') {
        return { activeWorkMs: 0 }
      }
      let remainingMs = durationMs
      let activeWorkMs = 0
      while (remainingMs > 0) {
        if (phase === 'break_required') {
          const consumedMs = Math.min(remainingMs, graceRemainingMs)
          graceRemainingMs -= consumedMs
          remainingMs -= consumedMs
          if (graceRemainingMs === 0) startBreak('prompted')
          continue
        }

        if (
          phase === 'breaking' &&
          breakRemainingMs !== undefined &&
          breakSource !== undefined &&
          activeBreakDurationMs !== undefined
        ) {
          const breakDurationMs = activeBreakDurationMs
          const elapsedBefore = breakDurationMs - breakRemainingMs
          const consumedMs = Math.min(remainingMs, breakRemainingMs)
          const evidenceStartsAt = Math.max(elapsedBefore, 5_000)
          const evidenceDurationMs = Math.max(0, elapsedBefore + consumedMs - evidenceStartsAt)

          if (activity === 'interactive_active' || activity === 'passive_inferred') {
            breakActivityEvidenceMs += evidenceDurationMs
          }

          breakRemainingMs -= consumedMs
          remainingMs -= consumedMs
          if (breakRemainingMs === 0) {
            const completedSource = breakSource
            pendingEvents.push(
              breakActivityEvidenceMs >= 10_000
                ? {
                    type: 'guided_break_interrupted',
                    source: completedSource,
                    attemptDurationMs: breakDurationMs
                  }
                : {
                    type: 'guided_break_completed',
                    source: completedSource,
                    durationMs: breakDurationMs
                  }
            )
            startNextCycle()
            return { activeWorkMs }
          }
          continue
        }

        const canBecomeNaturalBreak =
          (cyclePolicy.timingMode === 'smart' && activity === 'idle') ||
          activity === 'locked' ||
          activity === 'suspended'

        if (canBecomeNaturalBreak) {
          phase = 'idle'
          naturalBreakCandidateMs += remainingMs
          const requiredRestMs = cyclePolicy.breakDurationSeconds * 1_000
          if (!naturalBreakSatisfied && naturalBreakCandidateMs >= requiredRestMs) {
            naturalBreakSatisfied = true
            workProgressMs = 0
            cycleStarted = false
            cyclePolicy = currentPolicy
            pendingEvents.push({ type: 'natural_break_detected', durationMs: requiredRestMs })
          }
          return { activeWorkMs }
        }

        if (!countsAsWork(cyclePolicy.timingMode, activity)) {
          return { activeWorkMs }
        }

        naturalBreakCandidateMs = 0
        naturalBreakSatisfied = false
        phase = 'working'

        if (!cycleStarted) {
          cycleStarted = true
          pendingEvents.push({ type: 'work_cycle_started' })
        }

        const workDurationMs = cyclePolicy.workDurationSeconds * 1_000
        const consumedMs = Math.min(remainingMs, workDurationMs - workProgressMs)
        workProgressMs += consumedMs
        activeWorkMs += consumedMs
        remainingMs -= consumedMs
        if (workProgressMs === workDurationMs) {
          phase = 'break_required'
          pendingEvents.push({ type: 'break_required' })
          if (cyclePolicy.reminderMode === 'strict') startBreak('prompted')
        }
      }
      return { activeWorkMs }
    },

    getSnapshot() {
      const workDurationMs = cyclePolicy.workDurationSeconds * 1_000
      return {
        phase,
        workProgressMs,
        workRemainingMs: Math.max(0, workDurationMs - workProgressMs),
        ...(phase === 'break_required'
          ? { graceRemainingMs }
          : {}),
        ...(phase === 'breaking' && breakRemainingMs !== undefined && breakSource !== undefined
          ? {
              breakRemainingMs,
              breakSource,
              ...(activeBreakDurationMs === undefined ? {} : { breakDurationMs: activeBreakDurationMs })
            }
          : {})
      }
    },

    exportState() {
      const resumablePhase =
        phase === 'paused'
          ? phaseBeforePause === 'breaking'
            ? 'working'
            : phaseBeforePause
          : phase === 'breaking'
            ? 'working'
            : phase
      return {
        schemaVersion: 1,
        workProgressMs,
        cyclePolicy,
        paused: phase === 'paused',
        resumablePhase:
          resumablePhase === 'idle' ||
          resumablePhase === 'working' ||
          resumablePhase === 'break_required'
            ? resumablePhase
            : 'working'
      }
    },

    startGuidedBreak(source) {
      if (phase === 'breaking' || phase === 'paused') {
        return false
      }

      startBreak(source)
      return true
    },

    pause() {
      if (phase === 'breaking' || phase === 'paused') {
        return false
      }

      phaseBeforePause = phase
      phase = 'paused'
      pendingEvents.push({ type: 'pause_started' })
      return true
    },

    resume() {
      if (phase !== 'paused') {
        return false
      }

      phase = phaseBeforePause
      pendingEvents.push({ type: 'pause_ended' })
      return true
    },

    skipBreak() {
      if (
        phase !== 'breaking' ||
        breakRemainingMs === undefined ||
        breakSource === undefined ||
        activeBreakDurationMs === undefined
      ) {
        return false
      }

      pendingEvents.push({
        type: 'guided_break_skipped',
        source: breakSource,
        attemptDurationMs: activeBreakDurationMs - breakRemainingMs
      })
      startNextCycle()
      return true
    },

    updatePolicy(nextPolicy) {
      currentPolicy = nextPolicy
    },

    drainEvents() {
      const events = pendingEvents
      pendingEvents = []
      return events
    }
  }
}
