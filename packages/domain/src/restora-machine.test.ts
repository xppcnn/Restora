import { describe, expect, it } from 'vitest'

import { createRestoraMachine, defaultRestPolicy } from './restora-machine'

describe('RestoraMachine', () => {
  it('accumulates interactive work in Smart Mode and requires a break at the policy threshold', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      reminderMode: 'normal'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 45_000 })
    machine.elapse({ activity: 'idle', durationMs: 20_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'idle',
      workProgressMs: 45_000,
      workRemainingMs: 15_000
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 15_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'break_required',
      workProgressMs: 60_000,
      graceRemainingMs: 90_000
    })
    expect(machine.drainEvents().map((event) => event.type)).toEqual([
      'work_cycle_started',
      'break_required'
    ])
  })

  it('starts a prompted guided break when the normal-mode grace period expires', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 5 * 60,
      reminderMode: 'normal'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 60_000 })
    machine.drainEvents()
    machine.elapse({ activity: 'interactive_active', durationMs: 89_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'break_required',
      graceRemainingMs: 1_000
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 1_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'breaking',
      breakRemainingMs: 300_000,
      breakSource: 'prompted'
    })
    expect(machine.drainEvents()).toEqual([{ type: 'guided_break_started', source: 'prompted' }])
  })

  it('reconciles a delayed interval across the work threshold and grace deadline', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 20,
      gracePeriodSeconds: 90,
      reminderMode: 'normal'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 160_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'breaking',
      breakRemainingMs: 10_000,
      breakSource: 'prompted'
    })
    expect(machine.drainEvents().map((event) => event.type)).toEqual([
      'work_cycle_started',
      'break_required',
      'guided_break_started'
    ])
  })

  it('starts a prompted guided break immediately at the threshold in strict mode', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      reminderMode: 'strict'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 60_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'breaking',
      breakSource: 'prompted',
      breakRemainingMs: 300_000
    })
    expect(machine.drainEvents().map((event) => event.type)).toEqual([
      'work_cycle_started',
      'break_required',
      'guided_break_started'
    ])
  })

  it('completes a low-activity guided break at its fixed deadline and starts a new cycle', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 20,
      reminderMode: 'strict'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 60_000 })
    machine.drainEvents()
    machine.elapse({ activity: 'interactive_active', durationMs: 5_000 })
    machine.elapse({ activity: 'idle', durationMs: 15_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'working',
      workProgressMs: 0,
      workRemainingMs: 60_000
    })
    expect(machine.drainEvents()).toEqual([
      {
        type: 'guided_break_completed',
        source: 'prompted',
        durationMs: 20_000
      },
      { type: 'work_cycle_started' }
    ])
  })

  it('completes the guided break at its deadline despite computer activity', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 20,
      reminderMode: 'strict'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 60_000 })
    machine.drainEvents()
    machine.elapse({ activity: 'interactive_active', durationMs: 5_000 })
    machine.elapse({ activity: 'interactive_active', durationMs: 10_000 })
    machine.elapse({ activity: 'idle', durationMs: 5_000 })

    expect(machine.getSnapshot()).toMatchObject({ phase: 'working', workProgressMs: 0 })
    expect(machine.drainEvents()).toEqual([
      {
        type: 'guided_break_completed',
        source: 'prompted',
        durationMs: 20_000
      },
      { type: 'work_cycle_started' }
    ])
  })

  it('records an interrupted attempt only when the active break is terminated early', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      breakDurationSeconds: 20
    })

    machine.startGuidedBreak('prompted')
    machine.drainEvents()
    machine.elapse({ activity: 'interactive_active', durationMs: 8_000 })

    expect(machine.interruptBreak()).toBe(true)
    expect(machine.getSnapshot()).toMatchObject({ phase: 'working', workProgressMs: 0 })
    expect(machine.drainEvents()).toEqual([
      {
        type: 'guided_break_interrupted',
        source: 'prompted',
        attemptDurationMs: 8_000
      },
      { type: 'work_cycle_started' }
    ])
  })

  it('starts a full user-initiated break and records an intentional skip before the next cycle', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 20
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 30_000 })
    machine.drainEvents()

    expect(machine.startGuidedBreak('user_initiated')).toBe(true)
    expect(machine.startGuidedBreak('user_initiated')).toBe(false)
    machine.elapse({ activity: 'idle', durationMs: 4_000 })
    expect(machine.skipBreak()).toBe(true)

    expect(machine.getSnapshot()).toMatchObject({ phase: 'working', workProgressMs: 0 })
    expect(machine.drainEvents()).toEqual([
      { type: 'guided_break_started', source: 'user_initiated' },
      {
        type: 'guided_break_skipped',
        source: 'user_initiated',
        attemptDurationMs: 4_000
      },
      { type: 'work_cycle_started' }
    ])
  })

  it('excludes a manual pause and resumes the preserved work-cycle progress', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 30_000 })
    machine.drainEvents()

    expect(machine.pause()).toBe(true)
    machine.elapse({ activity: 'interactive_active', durationMs: 10 * 60_000 })
    expect(machine.getSnapshot()).toMatchObject({ phase: 'paused', workProgressMs: 30_000 })
    expect(machine.resume()).toBe(true)
    machine.elapse({ activity: 'interactive_active', durationMs: 30_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'break_required',
      workProgressMs: 60_000
    })
    expect(machine.drainEvents().map((event) => event.type)).toEqual([
      'pause_started',
      'pause_ended',
      'break_required'
    ])
  })

  it('infers a natural break only after a full break duration in Smart Mode', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 5 * 60,
      timingMode: 'smart'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 30_000 })
    machine.drainEvents()
    machine.elapse({ activity: 'idle', durationMs: 4 * 60_000 })

    expect(machine.getSnapshot()).toMatchObject({ phase: 'idle', workProgressMs: 30_000 })

    machine.elapse({ activity: 'idle', durationMs: 60_000 })

    expect(machine.getSnapshot()).toMatchObject({ phase: 'idle', workProgressMs: 0 })
    expect(machine.drainEvents()).toEqual([
      { type: 'natural_break_detected', durationMs: 5 * 60_000 }
    ])
  })

  it('finalizes a natural break with its actual duration when activity resumes', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 5 * 60,
      timingMode: 'smart'
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 30_000 })
    machine.drainEvents()
    machine.elapse({ activity: 'idle', durationMs: 12 * 60_000 })

    expect(machine.drainEvents()).toEqual([
      { type: 'natural_break_detected', durationMs: 5 * 60_000 }
    ])

    machine.elapse({ activity: 'interactive_active', durationMs: 1_000 })

    expect(machine.drainEvents()).toEqual([
      { type: 'natural_break_duration_finalized', durationMs: 12 * 60_000 },
      { type: 'work_cycle_started' }
    ])
  })

  it('counts unlocked idle time in Timer Mode but accepts a long lock as natural rest', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 10 * 60,
      breakDurationSeconds: 5 * 60,
      timingMode: 'timer'
    })

    machine.elapse({ activity: 'idle', durationMs: 2 * 60_000 })
    expect(machine.getSnapshot()).toMatchObject({
      phase: 'working',
      workProgressMs: 2 * 60_000
    })
    machine.drainEvents()

    machine.elapse({ activity: 'locked', durationMs: 5 * 60_000 })

    expect(machine.getSnapshot()).toMatchObject({ phase: 'idle', workProgressMs: 0 })
    expect(machine.drainEvents()).toEqual([
      { type: 'natural_break_detected', durationMs: 5 * 60_000 }
    ])
  })

  it('applies an updated RestPolicy only after the current cycle ends', () => {
    const machine = createRestoraMachine({
      ...defaultRestPolicy,
      workDurationSeconds: 60,
      breakDurationSeconds: 20
    })

    machine.elapse({ activity: 'interactive_active', durationMs: 30_000 })
    machine.updatePolicy({
      ...defaultRestPolicy,
      workDurationSeconds: 120,
      breakDurationSeconds: 30
    })
    machine.elapse({ activity: 'interactive_active', durationMs: 30_000 })

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'break_required',
      workRemainingMs: 0
    })

    machine.startGuidedBreak('prompted')
    expect(machine.getSnapshot()).toMatchObject({ breakRemainingMs: 20_000 })
    machine.skipBreak()

    expect(machine.getSnapshot()).toMatchObject({
      phase: 'working',
      workProgressMs: 0,
      workRemainingMs: 120_000
    })
  })

  it('restores persisted work progress and an explicit paused state', () => {
    const policy = { ...defaultRestPolicy, workDurationSeconds: 60 }
    const first = createRestoraMachine(policy)
    first.elapse({ activity: 'interactive_active', durationMs: 25_000 })
    first.pause()

    const restored = createRestoraMachine(policy, first.exportState())

    expect(restored.getSnapshot()).toMatchObject({
      phase: 'paused',
      workProgressMs: 25_000,
      workRemainingMs: 35_000
    })
    restored.resume()
    restored.elapse({ activity: 'interactive_active', durationMs: 35_000 })
    expect(restored.getSnapshot().phase).toBe('break_required')
  })
})
