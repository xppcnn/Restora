# ADR 0035: Timer Mode counts awake and unlocked time

## Status

Accepted

## Context

Smart Mode estimates interactive use from system idle time, which can undercount reading, watching, and meeting scenarios without input. Timer Mode should be a deliberate alternative with predictable semantics rather than a permission-degraded copy of Smart Mode.

Counting through system lock or suspend would still create obvious false work time.

## Decision

Timer Mode accumulates work while the computer is awake, the user session is unlocked, reminders are not manually paused, and a guided break is not active.

Ordinary keyboard or pointer inactivity does not pause Timer Mode. Timer Mode therefore does not use system idle duration to infer a natural break.

Both Smart Mode and Timer Mode pause or stop work accumulation during:

- Lock screen.
- System suspend or sleep.
- Manual reminder pause.
- Guided break.
- Application downtime.

In Timer Mode, an observed lock or suspend interval that lasts at least the configured break duration may be recorded as a natural break and reset the work cycle. An unlocked no-input interval cannot.

## Consequences

Timer Mode supports passive computer tasks that Smart Mode may undercount.

If the user walks away without locking the device, Timer Mode continues to accumulate work and may prompt too early. Product copy must state this tradeoff clearly.

Timer Mode and Smart Mode share the same rest-policy and lifecycle services but use different activity accumulation strategies.
