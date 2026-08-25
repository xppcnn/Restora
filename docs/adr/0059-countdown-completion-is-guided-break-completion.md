+# ADR 0059: Treat countdown completion as guided-break completion

## Status

Accepted

## Context

The previous V1 rule allowed a guided-break window to count down to zero and then label the result interrupted when system-idle samples contained enough activity. This contradicted the visible experience: users reasonably understand a completed countdown as a completed break. Electron idle time is also too coarse to prove whether a person rested, so using it to reject a completed attempt undermines trust.

## Decision

When a guided-break countdown reaches its fixed deadline, Restora records `guided_break_completed` regardless of keyboard or pointer activity observed during the countdown. Computer activity never resets, extends, or invalidates the countdown.

Restora continues recording privacy-preserving activity-presence segments for future local analysis, but those observations do not determine the V1 guided-break outcome.

Outcomes have the following user-visible meanings:

- `completed`: the configured countdown reached its deadline.
- `skipped`: the user deliberately selected the break window's skip action before the deadline.
- `interrupted`: the active break ended before the deadline because Restora was explicitly terminated. Historical interrupted records produced by earlier evaluator versions remain readable and are not rewritten.

An unexpected process crash may leave unobserved time and must not be retroactively claimed as completed rest.

This decision supersedes ADR 0009, ADR 0053, ADR 0054, and ADR 0055 where they define activity-based interruption.

## Consequences

The visible countdown and recorded result now have matching semantics.

Incidental input and coarse system-idle estimates can no longer turn a finished break into a negative result.

Activity during breaks remains available for future analysis without affecting V1 completion counts or guided-rest duration.

Tests must cover activity throughout the countdown, explicit skip, explicit application termination, deadline completion, and historical interrupted-event projection.

