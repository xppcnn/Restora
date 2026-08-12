# ADR 0026: Use powerMonitor as the V1 activity adapter

## Status

Accepted

## Context

Restora needs to distinguish interactive computer use from idle, lock, and sleep periods. A global keyboard and pointer hook can expose detailed input events but introduces a native dependency, macOS Accessibility permission, and a larger privacy surface. It still cannot identify passive use such as reading, watching a video, or joining a meeting without input.

Electron's `powerMonitor` exposes system idle time and lifecycle events without Restora receiving individual key presses, pointer events, or coordinates.

## Decision

V1 Smart Mode will use an `ActivityMonitor` port implemented with Electron `powerMonitor`.

The adapter uses:

- `getSystemIdleTime()` and `getSystemIdleState(idleThreshold)` on a short sampling interval.
- `lock-screen` and `unlock-screen` events.
- `suspend` and `resume` events.
- macOS session activation and deactivation events when useful.

Elapsed time is calculated from clock observations, not by assuming every interval callback ran on time. Lock and suspend states are authoritative and prevent active-time backfill after resume.

V1 does not install a global keyboard or pointer hook and does not request macOS Accessibility permission for activity detection. Smart Mode is available by default. Timer Mode remains a user-selectable wall-clock behavior, not a permission-degraded fallback.

The `ActivityMonitor` port remains replaceable. Platform-native implementations may be introduced later only if real-device validation demonstrates that `powerMonitor` is insufficient.

## Consequences

V1 has a smaller permission surface and does not collect raw input events.

Interactive use is detected well enough for minute-scale break reminders, but passive use can be classified as idle. V1 product copy and summaries must describe this as estimated interactive computer use.

Real-device validation must cover macOS hardware, lock and sleep cycles, long-running background operation, and later Windows support.

This decision supersedes ADR 0014 and narrows the V1 permission assumptions in ADR 0013 and ADR 0015.
