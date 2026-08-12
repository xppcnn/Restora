# ADR 0027: Model activity as provenance-aware segments

## Status

Accepted

## Context

V1 observes system idle time, which is useful for rest reminders but cannot fully identify passive computer use or productivity. Later phases may add optional screen-change or foreground-application signals. If all signals are collapsed into a single undifferentiated `activeTime`, future analytics and AI could present coarse estimates as precise facts.

Historical data cannot be enriched with signals that were not collected at the time. The event model must therefore preserve what was inferred, how it was inferred, and the confidence appropriate to that source.

## Decision

The activity domain model distinguishes these states:

- `interactive_active`: recent system input indicates interaction.
- `passive_inferred`: a future optional signal indicates likely use without input.
- `idle`: the system exceeded the configured idle threshold.
- `locked`: the user session is locked or inactive.
- `suspended`: the computer is sleeping or suspended.
- `unknown`: the adapter cannot classify the interval safely.

Normalized activity transitions include provenance metadata:

```ts
type ActivityStateChanged = {
  type: "activity_state_changed"
  from: ActivityState
  to: ActivityState
  source: "system_idle" | "screen_change" | "foreground_app"
  confidence: "high" | "medium" | "low"
  observedAt: number
  effectiveAt: number
  schemaVersion: number
}
```

Polling does not produce a persisted event every second. The adapter emits normalized state changes; projections derive contiguous activity segments from those transitions. `effectiveAt` may precede `observedAt` when system idle duration identifies when the idle threshold was crossed.

Confidence is source-derived metadata, not a claim of statistical probability. Derived summaries keep interactive, passive-inferred, idle, locked, suspended, and unknown durations distinguishable. Product surfaces may combine categories only when the label explains the estimate.

Future AI receives derived summaries with provenance and confidence. It must not infer deep work, productivity, or content from system-idle data alone.

## Consequences

V1 event data remains honest and useful when richer optional signals are added later.

Projections and analytics are slightly more complex than a single active-time counter.

Old V1 data remains coarse but can be interpreted correctly rather than silently upgraded into stronger claims.
