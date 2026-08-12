# ADR 0001: Local-first V1 with event-stream data model

## Status

Accepted

## Context

Restora is planned as a staged desktop health product. Phase 1 should be useful as a simple break reminder, while later phases may analyze computer usage patterns and provide AI-driven health suggestions.

The core tension is whether V1 should be modeled as a small timer utility or as the first slice of a larger behavior-understanding system.

## Decision

V1 will be positioned as a local-first break reminder, but its data model will be event-stream oriented from day one.

V1 will not require accounts, cloud sync, or AI analysis. User behavior data remains local by default.

Instead of storing only daily aggregates, the app records domain events such as:

- `work_started`
- `activity_detected`
- `idle_started`
- `break_prompted`
- `break_started`
- `break_skipped`
- `break_completed`

Aggregates such as total work time, total break time, and break completion count are derived from events.

## Consequences

This keeps the V1 product simple while preserving future room for health analytics, AI reports, personalization, and multi-device sync.

The tradeoff is that the first database schema and timer logic need more care than a purely aggregate-based timer app.
