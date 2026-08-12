# ADR 0015: Expose Smart Mode and Timer Mode

## Status

Accepted

## Context

Restora needs a user-facing way to explain the difference between activity-aware timing and predictable wall-clock timing. A previous UI reference used "smart mode" and "dull mode", but "dull mode" is not a good product term.

## Decision

V1 will expose two activity modes:

- Smart Mode: uses system idle time and lifecycle state to estimate interactive computer use.
- Timer Mode: uses simpler wall-clock timing and manual pause behavior.

The domain setting can be represented as:

```ts
activityMode: "smart" | "timer"
```

Neither V1 mode requires sensitive activity permission. Smart Mode may add optional screen-change detection in a later phase, but V1 Smart Mode does not include it.

Any future screen content capability must be explicitly described and separately authorized or enabled. It must not silently appear as part of an existing Smart Mode permission.

## Consequences

Users can choose between activity-aware and predictable wall-clock behavior.

The product avoids negative language for the fallback mode while preserving an upgrade path for richer activity detection.
