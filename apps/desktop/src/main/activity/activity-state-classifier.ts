import type { ActivityState, RestoraPhase } from '@restora/domain'

const BREAK_RECENT_INPUT_SECONDS = 2

type ActivityStateInput = {
  phase: RestoraPhase
  locked: boolean
  idleSeconds: number
  idleThresholdSeconds: number
}

export function classifyActivityState({
  phase,
  locked,
  idleSeconds,
  idleThresholdSeconds
}: ActivityStateInput): ActivityState {
  if (locked) return 'locked'
  if (phase === 'breaking') {
    return idleSeconds <= BREAK_RECENT_INPUT_SECONDS ? 'interactive_active' : 'idle'
  }
  return idleSeconds >= idleThresholdSeconds ? 'idle' : 'interactive_active'
}
