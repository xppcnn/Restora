# ADR 0032: Validate runtime boundaries with Zod 4

## Status

Accepted

## Context

TypeScript types do not validate runtime values. Restora receives values across IPC, parses JSON from SQLite, loads mutable settings, and may later import, synchronize, or receive AI-generated data. Invalid values at these boundaries could corrupt timer behavior or make event replay nondeterministic.

Repeating validation throughout trusted domain code would add noise and runtime cost without creating a stronger boundary.

## Decision

Restora will use Zod 4 as the common runtime validation library.

Schemas shared across process or persistence boundaries live in `packages/shared-types`. Static TypeScript types are inferred from schemas when the runtime contract is authoritative.

Validation is required at these boundaries:

- Renderer-to-main IPC request input.
- Persisted event envelope and `payload_json` replay, dispatched by event type and schema version.
- Settings loaded from SQLite and settings updates before persistence.
- Future import, synchronization, provider API, and AI response data.

Trusted values already constructed inside domain and application services are not repeatedly parsed.

Boundary object schemas reject unexpected fields where a closed contract is intended. Validation failures map to stable application error codes and safe diagnostic details; raw stack traces, SQL errors, and secret values are not returned to the renderer.

V1 uses standard `zod`, not `zod/mini`, because developer clarity matters more than a small desktop bundle-size reduction.

## Consequences

Runtime contracts and TypeScript types remain aligned at privileged boundaries.

Event replay can fail explicitly on unsupported or malformed payload versions instead of silently deriving incorrect summaries.

Shared schemas must avoid importing Electron, Drizzle, or application-service implementations.
