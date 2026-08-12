# ADR 0049: Treat notifications as a fallible reminder channel

## Status

Accepted

## Context

System notifications are a useful low-interruption signal, but the user can deny or later revoke authorization, macOS can suppress delivery, and the notification API can fail. If timer progress depended on a successful notification call, Restora could stop enforcing its core rest loop without making that failure visible.

Notification delivery also cannot prove that the user saw or acted on the reminder.

## Decision

First-run setup explains that Restora uses notifications for early break prompts. The main process requests notification authorization only after the user completes setup.

The notification adapter queries and exposes the operating system's actual authorization state. Settings displays that state and provides an explicit action to open the relevant macOS settings when authorization is denied or unavailable. Restora does not repeatedly trigger the system authorization request after denial.

Notification authorization and each delivery attempt are side effects of authoritative domain transitions. A successful send does not complete a reminder, and denial or send failure does not block or roll back `BREAK_REQUIRED`, grace-period expiration, or `BREAKING`.

In normal mode, Restora attempts a system notification and updates the tray when the work threshold is reached. Regardless of notification availability, expiration of the grace period shows BreakWindow. Strict mode continues to show BreakWindow according to its policy without depending on notifications.

Notification failures use stable error codes in sanitized local diagnostics. They do not contain event payloads, notification body text beyond fixed template identifiers, or operating-system internals exposed to the renderer.

## Consequences

Denied or failed notifications reduce early visibility but cannot disable the core break intervention.

The timer state machine remains deterministic and independent of an unreliable presentation API.

The settings and tray UI need clear degraded states without repeatedly pressuring the user for permission.

Tests must separately assert domain transitions, attempted delivery, authorization states, failure handling, tray fallback, and eventual BreakWindow presentation.
