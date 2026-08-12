# ADR 0036: Snapshot rest policy at cycle boundaries

## Status

Accepted

## Context

Users can change work duration, break duration, timing mode, reminder mode, idle threshold, and grace period while a work cycle or guided break is running. Applying mutable settings retroactively can trigger an immediate unexpected reminder and makes event replay depend on settings that may no longer exist.

## Decision

Each work cycle snapshots the minimum applicable `RestPolicy` in its `work_cycle_started` event. Each guided break likewise uses the break duration captured when that break begins.

Settings changes update the current settings table but apply to the next work cycle by default. The active work cycle and active guided break continue with their existing snapshots.

The cycle snapshot includes at least:

```ts
type RestPolicySnapshot = {
  workDurationSeconds: number
  breakDurationSeconds: number
  timingMode: "smart" | "timer"
  reminderMode: "normal" | "strict"
  idleThresholdSeconds: number
  gracePeriodSeconds: number
}
```

V1 may offer an explicit restart-current-cycle action when the user wants new settings to apply immediately. That action emits a deliberate cycle-reset event; settings changes alone never reset progress implicitly.

Projections interpret historical cycles from the captured policy snapshot rather than current settings.

## Consequences

Timer behavior and historical replay remain deterministic after policy changes.

Users may need to restart a cycle explicitly when they expect a new duration to take effect immediately.

Policy snapshots duplicate a small amount of configuration in events, but preserve the context required to interpret behavior facts.
