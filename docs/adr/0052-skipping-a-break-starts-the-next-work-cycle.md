# ADR 0052: Skipping a break starts the next work cycle

## Status

Accepted

## Context

Once BreakWindow is visible, the user may need to leave the guided break deliberately. Offering application pause inside the break surface would mix a global observation control with a break outcome and could let pause obscure adherence behavior.

If skipping returned to the already threshold-reached work cycle, Restora would immediately require the same break again. That would make the escape path ineffective and encourage users to quit the application instead.

## Decision

BreakWindow does not expose Pause Restora. It exposes the guided-break actions appropriate to the active reminder mode, including an explicit skip or escape action.

An accepted skip performs one authoritative application transition:

1. Persist `break_skipped` for the active `breakSessionId` with no guided-rest duration.
2. End the threshold-reached work cycle.
3. Start the next work cycle at zero progress using a fresh snapshot of the latest current RestPolicy.
4. Close every window in the BreakWindow group and update tray and ControlWindow snapshots.

The event append and durable current-cycle update occur in one main-owned repository transaction. Repeated commands from other display windows are ignored through the idempotency rule in ADR 0050.

Normal mode uses a clear confirmation for skip. Strict mode may require a deliberate long press or stronger confirmation, but it cannot remove the escape path.

## Consequences

The user can leave a break and continue working without an immediate repeat prompt.

Skip rate remains honest because no rest duration or completion is inferred.

Rest-policy edits made during the previous cycle take effect when the post-skip cycle begins.

Application pause remains available only from the tray or ControlWindow outside the BreakWindow action surface.
