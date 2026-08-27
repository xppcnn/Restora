import { z } from 'zod'

const durationSecondsSchema = z.number().int().positive().max(24 * 60 * 60)

export const restPolicySchema = z
  .object({
    workDurationSeconds: durationSecondsSchema,
    breakDurationSeconds: durationSecondsSchema,
    timingMode: z.enum(['smart', 'timer']),
    reminderMode: z.enum(['normal', 'strict']),
    idleThresholdSeconds: durationSecondsSchema,
    gracePeriodSeconds: z.number().int().nonnegative().max(15 * 60)
  })
  .strict()

export type RestPolicyContract = z.infer<typeof restPolicySchema>

export const themeSchema = z.enum(['system', 'light', 'dark'])
export const activityStateSchema = z.enum([
  'interactive_active',
  'passive_inferred',
  'idle',
  'locked',
  'suspended',
  'unknown'
])
export const appPhaseSchema = z.enum([
  'idle',
  'working',
  'break_required',
  'breaking',
  'paused'
])
export const breakSourceSchema = z.enum(['prompted', 'user_initiated'])
export const breakOutcomeSchema = z.enum(['completed', 'interrupted', 'skipped', 'natural'])
export const activitySourceSchema = z.enum([
  'system_idle',
  'system_session',
  'screen_change',
  'foreground_app'
])
export const activityConfidenceSchema = z.enum(['high', 'medium', 'low'])

export const appSettingsSchema = z
  .object({
    restPolicy: restPolicySchema,
    theme: themeSchema,
    launchAtLogin: z.boolean(),
    onboardingCompleted: z.boolean()
  })
  .strict()

export const machineRuntimeStateSchema = z
  .object({
    schemaVersion: z.literal(1),
    workProgressMs: z.number().nonnegative(),
    cyclePolicy: restPolicySchema,
    paused: z.boolean(),
    resumablePhase: z.enum(['idle', 'working', 'break_required'])
  })
  .strict()

export const runtimeCheckpointSchema = z
  .object({
    savedAtMs: z.number().int().nonnegative(),
    state: machineRuntimeStateSchema
  })
  .strict()

export const activityBucketSchema = z
  .object({
    startMinute: z.number().int().min(0).max(23 * 60 + 45),
    interactiveRatio: z.number().min(0).max(1).nullable(),
    guidedRestRatio: z.number().min(0).max(1),
    naturalRestRatio: z.number().min(0).max(1),
    pausedRatio: z.number().min(0).max(1),
    confidence: z.number().min(0).max(1).nullable()
  })
  .strict()

export const todaySummarySchema = z
  .object({
    activeWorkMs: z.number().nonnegative(),
    completedGuidedRestMs: z.number().nonnegative(),
    naturalRestMs: z.number().nonnegative(),
    completedGuidedBreakCount: z.number().int().nonnegative(),
    interruptedPromptedBreakCount: z.number().int().nonnegative(),
    skippedPromptedBreakCount: z.number().int().nonnegative(),
    activityBuckets: z.array(activityBucketSchema).length(96)
  })
  .strict()

export const restRecordSchema = z
  .object({
    id: z.string().uuid(),
    startedAtMs: z.number().int().nonnegative(),
    endedAtMs: z.number().int().nonnegative(),
    outcome: breakOutcomeSchema,
    source: breakSourceSchema.nullable(),
    restDurationMs: z.number().nonnegative(),
    attemptDurationMs: z.number().nonnegative()
  })
  .strict()

export const presentationProjectionSchema = z
  .object({
    localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    today: todaySummarySchema,
    recentRestRecords: z.array(restRecordSchema).max(50)
  })
  .strict()

export const systemStatusSchema = z
  .object({
    notificationAuthorization: z.enum(['unknown', 'granted', 'denied', 'unavailable']),
    launchAtLoginRequested: z.boolean(),
    launchAtLoginEnabled: z.boolean(),
    databaseSizeBytes: z.number().int().nonnegative()
  })
  .strict()

export const appSnapshotSchema = z
  .object({
    version: z.literal(1),
    phase: appPhaseSchema,
    activityState: activityStateSchema,
    workProgressMs: z.number().nonnegative(),
    workRemainingMs: z.number().nonnegative(),
    graceRemainingMs: z.number().nonnegative().optional(),
    breakRemainingMs: z.number().nonnegative().optional(),
    breakDurationMs: z.number().positive().optional(),
    breakSource: breakSourceSchema.optional(),
    settings: appSettingsSchema,
    today: todaySummarySchema,
    recentRestRecords: z.array(restRecordSchema),
    system: systemStatusSchema
  })
  .strict()

export const updateSettingsInputSchema = appSettingsSchema.partial().strict()

export const operationResultSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true) }).strict(),
  z
    .object({
      ok: z.literal(false),
      code: z.enum([
        'INVALID_INPUT',
        'INVALID_STATE',
        'PERSISTENCE_ERROR',
        'PLATFORM_ERROR'
      ])
    })
    .strict()
])

const eventEnvelope = {
  sequence: z.number().int().positive(),
  eventId: z.string().uuid(),
  occurredAtMs: z.number().int().nonnegative(),
  schemaVersion: z.literal(1)
} as const

const emptyEventPayloadSchema = z.object({}).strict()
const breakStartedPayloadSchema = z.object({ source: breakSourceSchema }).strict()
const breakCompletedPayloadSchema = z
  .object({ source: breakSourceSchema, durationMs: z.number().nonnegative() })
  .strict()
const breakAttemptPayloadSchema = z
  .object({ source: breakSourceSchema, attemptDurationMs: z.number().nonnegative() })
  .strict()
const emptyBehaviorEventSchema = <T extends string>(type: T) =>
  z.object({ ...eventEnvelope, type: z.literal(type), payload: emptyEventPayloadSchema }).strict()
const breakAttemptEventSchema = <T extends 'guided_break_interrupted' | 'guided_break_skipped'>(
  type: T
) =>
  z
    .object({
      ...eventEnvelope,
      type: z.literal(type),
      payload: breakAttemptPayloadSchema
    })
    .strict()

export const persistedBehaviorEventSchema = z.discriminatedUnion('type', [
  emptyBehaviorEventSchema('work_cycle_started'),
  emptyBehaviorEventSchema('break_required'),
  emptyBehaviorEventSchema('pause_started'),
  emptyBehaviorEventSchema('pause_ended'),
  z
    .object({
      ...eventEnvelope,
      type: z.literal('guided_break_started'),
      payload: breakStartedPayloadSchema
    })
    .strict(),
  z
    .object({
      ...eventEnvelope,
      type: z.literal('guided_break_completed'),
      payload: breakCompletedPayloadSchema
    })
    .strict(),
  breakAttemptEventSchema('guided_break_interrupted'),
  breakAttemptEventSchema('guided_break_skipped'),
  z
    .object({
      ...eventEnvelope,
      type: z.literal('natural_break_detected'),
      payload: z.object({ durationMs: z.number().nonnegative() }).strict()
    })
    .strict(),
  z
    .object({
      ...eventEnvelope,
      type: z.literal('natural_break_duration_finalized'),
      payload: z
        .object({
          naturalBreakId: z.string().uuid(),
          durationMs: z.number().nonnegative()
        })
        .strict()
    })
    .strict(),
  z
    .object({
      ...eventEnvelope,
      type: z.literal('activity_state_changed'),
      payload: z
        .object({
          from: activityStateSchema,
          to: activityStateSchema,
          source: activitySourceSchema,
          confidence: activityConfidenceSchema,
          observedAtMs: z.number().int().nonnegative(),
          effectiveAtMs: z.number().int().nonnegative()
        })
        .strict()
    })
    .strict(),
  z
    .object({
      ...eventEnvelope,
      type: z.literal('activity_segment_recorded'),
      payload: z
        .object({
          state: activityStateSchema,
          source: activitySourceSchema,
          confidence: activityConfidenceSchema,
          startedAtMs: z.number().int().nonnegative(),
          endedAtMs: z.number().int().nonnegative(),
          durationMs: z.number().nonnegative(),
          activeWorkMs: z.number().nonnegative()
        })
        .strict()
        .refine(
          ({ activeWorkMs, durationMs, endedAtMs, startedAtMs }) =>
            activeWorkMs <= durationMs && endedAtMs >= startedAtMs,
          { message: 'Invalid activity segment bounds' }
        )
    })
    .strict()
])

export type ActivityStateContract = z.infer<typeof activityStateSchema>
export type ActivityConfidence = z.infer<typeof activityConfidenceSchema>
export type ActivitySource = z.infer<typeof activitySourceSchema>
export type AppSettings = z.infer<typeof appSettingsSchema>
export type AppSnapshot = z.infer<typeof appSnapshotSchema>
export type OperationResult = z.infer<typeof operationResultSchema>
export type PresentationProjection = z.infer<typeof presentationProjectionSchema>
export type RestRecord = z.infer<typeof restRecordSchema>
export type TodaySummary = z.infer<typeof todaySummarySchema>
export type UpdateSettingsInput = z.infer<typeof updateSettingsInputSchema>
export type PersistedBehaviorEventContract = z.infer<typeof persistedBehaviorEventSchema>

export type RestoraRendererApi = {
  ready(): void
  getAppSnapshot(): Promise<AppSnapshot>
  onAppSnapshotChanged(listener: (snapshot: AppSnapshot) => void): () => void
  updateSettings(input: UpdateSettingsInput): Promise<OperationResult>
  pause(): Promise<OperationResult>
  resume(): Promise<OperationResult>
  startBreak(): Promise<OperationResult>
  skipBreak(): Promise<OperationResult>
  clearHistory(): Promise<OperationResult>
  resetApplication(): Promise<OperationResult>
  openNotificationSettings(): Promise<OperationResult>
}

export type BreakRendererApi = Pick<
  RestoraRendererApi,
  'ready' | 'getAppSnapshot' | 'onAppSnapshotChanged' | 'skipBreak'
>
