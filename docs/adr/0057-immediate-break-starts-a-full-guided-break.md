# ADR 0057: Immediate Break starts a full guided break

## Status

Accepted

## Context

The tray includes an Immediate Break command. It could start an abbreviated timer, merely reveal a reminder, or enter the same guided-break flow used after a work threshold. Multiple break implementations would create inconsistent duration, display, activity, and outcome behavior.

## Decision

Selecting Immediate Break while Restora is working starts a full user-initiated guided break immediately.

The break snapshots the latest current RestPolicy's break duration and creates the synchronized BreakWindow group on all connected displays. It uses the fixed deadline, lock and suspend behavior, and completed, interrupted, or skipped outcomes defined for prompted guided breaks. ADR 0059 defines that reaching the deadline is completion regardless of observed computer activity.

The start event preserves `user_initiated` as its source so projections can distinguish it from a threshold-prompted guided break.

When a user-initiated guided break completes, its configured duration contributes to guided-rest duration and it increments completed guided-break count. Detailed history retains its origin even when Today Summary combines completed guided-break totals.

Interrupted and skipped user-initiated outcomes also remain in detailed rest history with their `user_initiated` source. They do not enter Today Summary's prompted interruption and skip counts or reminder-effectiveness aggregates.

The action is unavailable while a guided break is already active. Repeated tray commands for the same transition are idempotent and cannot create parallel break sessions.

## Consequences

Restora has one guided-break engine rather than a separate manual timer path.

Users receive the configured full break experience immediately across all displays.

Summary projections must retain break origin even if the UI later combines some totals.

Projections count completed user-initiated breaks as genuine guided rest rather than treating them as an untracked manual timer.

The rest-history view can show every user-initiated outcome without making a voluntary attempt look like failure to follow a system reminder.
