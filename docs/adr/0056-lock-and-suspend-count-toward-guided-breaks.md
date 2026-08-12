# ADR 0056: Count lock and suspend toward guided breaks

## Status

Accepted

## Context

Locking the screen or allowing the computer to sleep is strong evidence that the user stopped interacting with the computer. Requiring the user to wait through the guided-break duration again after unlock or resume would penalize a valid rest behavior.

During system sleep the Electron process cannot run its normal callbacks, so deadline processing may happen only after resume. This must not create a second break window or extend the required rest.

## Decision

An authoritative lock or suspend observation during an active guided break counts as low-activity guided-break time. It adds no activity evidence and does not pause or extend the fixed break requirement.

Before suspend, Main persists the active break snapshot and lifecycle boundary. On resume, it reconciles the observed suspend interval with the saved break start, configured duration, and fixed wall-clock target used for lifecycle recovery. Runtime durations while the process is executing continue to use the monotonic clock defined by ADR 0029.

If the configured break duration was satisfied while the session was locked or the computer was suspended, Main records one `break_completed` outcome, closes any surviving BreakWindow instances, and starts the next work cycle. Unlock or resume does not recreate the completed break surface.

The persisted event records the actual observation time and the effective completion boundary separately. Guided-rest duration is capped at the configured break duration; extra locked or suspended time is not added to that guided break and may be classified separately by normal activity-segment rules.

If the process disappears without a matching authoritative lifecycle boundary, Restora does not assume the unobserved application gap was guided rest. ADR 0033's unknown-gap recovery remains authoritative.

## Consequences

Locking the screen or sleeping the computer can complete a guided break naturally.

Sleep completion may be persisted after the effective deadline, so event payload and projections must distinguish observation time from effective time.

The lifecycle recovery path needs idempotent deadline handling to prevent duplicate completion events after resume.

Tests must cover lock before and after the deadline, suspend and resume across the deadline, extra sleep duration, wall-clock correction, missing lifecycle boundaries, and renderer cleanup after resume.
