# ADR 0053: Keep a fixed guided-break deadline

## Status

Superseded by ADR 0059

## Context

Restora needs to classify a guided break when the user interacts with the computer during its countdown. Restarting or extending the timer after every input could trap the user in a break window, especially when incidental input or an urgent task occurs.

Completion, interruption, and deliberate skip must remain distinct outcomes even though each ends the current break session.

## Decision

A guided break captures its duration when it starts and calculates one fixed deadline with the runtime monotonic clock. Computer activity during the break never resets or extends that deadline.

At the deadline, Main evaluates the accumulated break-activity evidence:

- Sufficiently low activity records `break_completed`.
- Qualifying computer activity records `break_interrupted`.

In either case, Main ends the active break session, closes every window in the BreakWindow group, and starts the next work cycle at zero using the latest current RestPolicy. The outcome event and durable next-cycle state are committed atomically.

An explicit early exit remains a separate `break_skipped` outcome governed by ADR 0052. Incidental or detected activity cannot become a skip because skip expresses user intent.

Lock and suspend observations satisfy low-activity break evidence according to ADR 0056.

ADR 0054 defines the V1 activity-evidence thresholds used by this evaluation.

ADR 0055 defines how interrupted attempt duration differs from completed guided-rest duration in projections.

## Consequences

The break experience has a predictable end time and cannot be extended indefinitely by input.

Completion, interruption, and skip all advance the cycle while preserving different adherence meanings.

The implementation needs a deterministic break-activity evaluator and must ignore the input that initiated the guided break itself.

Tests must cover no activity, incidental activity boundaries, qualifying activity, explicit skip, lock, suspend, duplicate deadline processing, and atomic next-cycle creation.
