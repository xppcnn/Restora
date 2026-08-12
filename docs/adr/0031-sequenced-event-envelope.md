# ADR 0031: Order local events by sequence, not timestamp

## Status

Accepted

## Context

Behavior events need a stable replay order, a unique identity, calendar placement, and independently evolvable payload schemas. Wall-clock timestamps cannot provide a reliable total order because the device clock can move forward or backward.

Future synchronization may need globally unique event identities, but V1 remains local and does not need a distributed ordering protocol.

## Decision

Every persisted behavior event uses this logical envelope:

```ts
type EventEnvelope<T> = {
  sequence: number
  eventId: string
  type: string
  occurredAt: number
  schemaVersion: number
  payload: T
}
```

SQLite assigns `sequence` with an integer autoincrement primary key. It is the canonical local replay and projection order.

`eventId` is generated with `crypto.randomUUID()` and has a unique constraint. It supports deduplication, diagnostics, and a future synchronization identity without adding an identifier library.

`occurredAt` is UTC epoch milliseconds from the wall clock. It places an event in calendar projections but does not determine event-stream order.

`schemaVersion` versions the payload contract for the specific event type. Database schema migration and event payload migration are handled independently.

The V1 event table contains at least:

```text
behavior_events
├── sequence        INTEGER PRIMARY KEY AUTOINCREMENT
├── event_id        TEXT UNIQUE NOT NULL
├── type            TEXT NOT NULL
├── occurred_at_ms  INTEGER NOT NULL
├── schema_version  INTEGER NOT NULL
└── payload_json    TEXT NOT NULL
```

## Consequences

Clock corrections cannot reorder local event replay.

Projection checkpoints can store the last applied sequence and resume deterministically.

Future multi-device synchronization will require an additional merge model; local sequence values are not globally comparable.
