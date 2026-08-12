# ADR 0007: Idle pauses the active work cycle

## Status

Accepted

## Context

Restora's timer state machine needs precise semantics for `IDLE`. If idle resets the work cycle too aggressively, users may never receive reminders after short interruptions. If idle is ignored entirely, the app may ask users to rest immediately after they have already been away from the computer for a long time.

## Decision

`IDLE` means active-work accumulation is paused, not that the work cycle has ended.

The V1 timer states are:

```text
IDLE
WORKING
BREAK_REQUIRED
BREAKING
```

Rules:

- Moving from `WORKING` to `IDLE` pauses active-work accumulation.
- The current active-work total is not cleared when entering `IDLE`.
- Moving from `IDLE` back to `WORKING` resumes from the previous active-work total.
- A long idle period may be treated as a natural break and can generate `natural_break_detected`.
- A short idle period does not necessarily complete the break requirement.

ADR 0034 replaces the provisional fixed long-idle threshold. Natural rest is inferred after `idleThresholdSeconds` followed by a full `breakDurationSeconds` of idle time.

## Consequences

Short interruptions do not erase progress toward a reminder, while long absences can satisfy the health intent of resting.

The state machine needs separate handling for idle detection, natural break detection, and formal break completion.
