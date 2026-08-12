# ADR 0037: Keep main authoritative and mirror snapshots in Zustand

## Status

Accepted

## Context

Restora's timer, activity detection, persistence, and lifecycle handling continue when the main window is hidden. If the renderer owns or independently derives business state, closing or recreating a window can lose state and produce disagreement with the tray, notifications, or break window.

The renderer still needs efficient React subscriptions for frequently changing display fields and temporary interface state.

## Decision

The main-process application service is the single authority for timer state, active policy snapshot, activity state, reminder state, and derived summaries.

The preload API exposes:

- An initial `getAppSnapshot()` query.
- Explicit business commands.
- A typed `onAppSnapshotChanged()` subscription that returns an unsubscribe function.

The renderer mirrors the latest main-process snapshot in a lightweight Zustand store. It may also keep temporary presentation state such as the selected view, form drafts, and modal visibility.

The renderer store does not:

- Run the timer or rest state machine.
- Decide whether a break completed.
- Persist settings or behavior data.
- Reconstruct projections.
- Use Zustand persistence middleware.

Main may publish display snapshots up to once per second while a visible countdown needs second-level updates. Components subscribe through narrow selectors so unrelated views do not rerender on every tick.

V1 will not add Redux, TanStack Query, or a renderer event bus. Renderer commands wait for main-process results or a subsequent authoritative snapshot instead of committing durable optimistic state.

## Consequences

Window recreation, tray behavior, and hidden background operation share one consistent application state.

Renderer code stays small and testable as a presentation client.

Snapshot contracts require versioning discipline and integration tests across main, preload, and renderer.
