# ADR 0034: Infer natural rest only after idle plus a full break duration

## Status

Accepted

## Context

Restora must avoid treating every brief pause in input as rest. It also should not require a separate user-facing natural-break threshold when the user has already configured an idle threshold and desired break duration.

An earlier provisional rule suggested that long idle might mean approximately 30 minutes. That fixed value is disconnected from the user's configured rest policy.

## Decision

Smart Mode uses two consecutive periods:

1. After `idleThresholdSeconds` without qualifying interaction, the activity state becomes `idle` and active-work accumulation pauses.
2. Only after the idle state then lasts for a full `breakDurationSeconds` does Restora infer a natural break and reset the current work cycle.

With the V1 default idle threshold of 180 seconds and a five-minute break, natural rest is inferred after eight continuous minutes without input.

The first idle threshold is an activity-classification buffer and is not counted as rest. This prevents the same time from being counted as both active work and natural rest.

The inferred natural break retains `source: "system_idle"` and medium confidence. It remains distinct from a guided break and must not be presented as verified physical rest.

V1 does not expose a separate `naturalBreakThresholdSeconds` setting. The threshold derives from the current `RestPolicy`.

## Consequences

Short reading, thinking, and interruption periods are less likely to reset reminder progress.

Changing the configured break duration also changes how much idle time is required before a natural break is inferred.

This decision replaces the provisional 30-minute suggestion in ADR 0007.
