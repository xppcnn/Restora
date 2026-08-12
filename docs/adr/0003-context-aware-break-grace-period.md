# ADR 0003: Break prompts use a short grace period

## Status

Accepted

## Context

Restora needs to remind the user to rest without feeling hostile or randomly disruptive. A break prompt shown exactly at the threshold may interrupt active typing or a short flow state, while unlimited postponement weakens the product's health value.

## Decision

V1 will use a lightweight context-aware grace period before showing an interruptive break window.

When active work time reaches the configured work duration, the timer enters `BREAK_REQUIRED`.

In normal mode:

- If the user is actively typing or moving the mouse, the app first uses a lower-interruption signal such as a system notification or tray status update.
- The user receives a fixed 90-second grace period.
- After the grace period expires, the app shows the break window.

In strict mode, the app skips the grace period and enters the break window immediately.

V1 does not expose grace-period configuration in Settings. The internal RestPolicy snapshot still carries the value so running-cycle behavior remains deterministic and later versions can evolve the policy explicitly.

System notification delivery is not required for the timer transition. ADR 0049 defines notification authorization, delivery failure, and fallback behavior.

V1 will not use AI or deep app-context analysis to infer whether the user is in a meeting, coding flow, or other complex work state.

## Consequences

The reminder experience is less annoying while still preserving a clear health intervention.

The timer state machine must represent `BREAK_REQUIRED` separately from `BREAKING`, and the app must track the start and expiration of the grace period.
