# ADR 0029: Use a lightweight dual-clock strategy

## Status

Accepted

## Context

Restora needs both calendar placement and reliable elapsed durations. Wall-clock time identifies when an event happened and supports daily distributions, but it can jump when the user changes system time, time zone, daylight-saving rules, or automatic clock synchronization. Interval callback counts are also unreliable when the process is delayed.

A full time-synchronization subsystem would be unnecessary for V1.

## Decision

Restora will use two time sources with narrow responsibilities:

- Wall-clock epoch time, provided by `Date.now()`, timestamps persisted facts and places activity in daily and hourly distributions.
- Monotonic process time, provided by `performance.now()` or an equivalent monotonic source, calculates elapsed duration while the process is running.

The timer never accumulates work by counting interval callbacks. A callback wakes the timer service, which calculates the elapsed monotonic delta since the previous observation.

Accumulated progress is persisted when meaningful state transitions occur, including activity-state changes, work-cycle transitions, break transitions, lock, suspend, normal shutdown, and policy changes that affect the active cycle.

V1 does not persist a monotonic timestamp as part of every behavior event. Monotonic values are process-local and are not compared across application restarts. On restart, persisted accumulated duration and new activity observations establish the next runtime baseline. Unobserved gaps remain unknown.

The domain timer depends on an injectable clock contract so tests can advance wall and elapsed time independently without real waiting.

## Consequences

Live countdowns do not jump when the wall clock is corrected, while events remain queryable by real-world date and time.

Day and hour projections can use wall-clock event placement, while segment durations use accumulated monotonic deltas.

Sleep, lock, restart, and time-zone behavior still require explicit lifecycle and projection rules; dual clocks do not infer those states by themselves.
