# ADR 0028: Use a hybrid event stream and projection model

## Status

Accepted

## Context

Restora needs immutable behavior facts so summaries and future analysis can be recalculated. It also has ordinary mutable configuration such as rest policy, appearance, startup behavior, and feature settings. Treating every setting change and UI preference as a domain event would add full event-sourcing complexity without improving the V1 product loop.

Long-running event history also makes full replay on every startup increasingly expensive, even though projections must remain rebuildable.

## Decision

Restora will use a hybrid persistence model:

- Behavior facts are appended to an immutable local event stream.
- Current user configuration is stored in ordinary settings tables.
- Current timer state and summaries are projections derived from behavior events and current policy.
- Projection checkpoints may be persisted as performance optimizations.
- A projection can be deleted and rebuilt from the applicable event history.

Behavior events include facts such as activity-state transitions, work-cycle transitions, break prompts, break starts, completions, interruptions, skips, natural-break detection, and application lifecycle boundaries.

Settings such as `RestPolicy`, timing mode, theme, startup-at-login choice, and future optional capability toggles are read as current configuration. Changes that materially affect behavioral interpretation may additionally emit an audit event, but the event stream is not the only way to load settings.

An application start after an unobserved gap does not classify the gap as active work or rest. The interval remains `unknown` unless a separately defined recovery rule can establish a fact from an authoritative system signal.

Restora will implement a small project-owned `EventStore` and projection pipeline. V1 will not adopt a general event-sourcing framework or external message broker.

## Consequences

Behavior analytics remain reproducible while configuration reads and writes stay simple.

Projection logic requires deterministic tests and checkpoint-version handling.

Event schema evolution and database schema migration remain separate concerns and both require explicit versions.
