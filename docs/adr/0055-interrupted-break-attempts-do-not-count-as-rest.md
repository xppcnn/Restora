# ADR 0055: Do not count interrupted break attempts as guided rest

## Status

Superseded by ADR 0059

## Context

An interrupted BreakWindow can remain open for the full configured duration while the user continues using the computer. Counting that elapsed window time as guided rest would inflate health statistics and claim a rest outcome that Restora's own activity evidence rejected.

The duration of the attempt is still a useful fact for future local analysis and debugging adherence behavior, so discarding it entirely would also lose information.

## Decision

`break_interrupted` records the active `breakSessionId`, the guided-break start and fixed deadline, the actual attempt duration, the evaluator version, and the normalized interruption reason. It does not contain raw activity samples.

An interrupted outcome:

- Increments `interruptedBreakCount`.
- Contributes zero to completed guided-break count.
- Contributes zero to guided-rest duration.
- Preserves attempt duration in a separate interrupted-attempt aggregate available to future analysis.
- Starts the next work cycle according to ADR 0053.

V1 Today Summary displays the interrupted-break count. Its primary rest-duration metric combines only completed guided-rest duration and separately identified natural-rest duration; it does not include interrupted attempt duration.

Break-adherence projections keep completed, interrupted, and skipped outcomes distinct rather than reducing all non-completions to one category.

## Consequences

Rest duration remains conservative and cannot be inflated by an open window during continued computer use.

Future analysis can distinguish a full-duration interrupted attempt from an immediate deliberate skip without claiming either was completed rest.

Projection schemas and tests need separate fields for guided-rest duration, interrupted count, and interrupted-attempt duration.
