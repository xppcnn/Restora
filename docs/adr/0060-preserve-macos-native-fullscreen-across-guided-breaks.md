+# ADR 0060: Preserve macOS native full-screen across guided breaks

## Status

Accepted

## Context

Users expect macOS native full-screen behavior: moving the pointer to the top edge reveals the system menu bar, title bar, and traffic-light controls, including the control used to leave full-screen. Simulating this area in Renderer would not provide the native menu or window controls.

A visible native-full-screen ControlWindow occupies its own Space and can compete with the per-display simple-full-screen BreakWindow group when a guided break begins.

## Decision

ControlWindow remains framed, uses the hidden-inset title bar, and allows macOS native full-screen. macOS owns the top-edge hover behavior and reveals the native menu and traffic-light controls without Renderer pointer handling.

When Main enters `BREAKING`, it records whether ControlWindow is visible and temporarily hides it before creating the BreakWindow group. When the break ends, Main restores and focuses ControlWindow only if it was visible before the break. Hiding does not discard its native full-screen state, so the restored window returns to the same full-screen Space.

A ControlWindow that was already hidden in the tray remains hidden after the break.

When the user closes a native-full-screen ControlWindow, Main first requests exit from full-screen and waits for `leave-full-screen` before hiding the window to the tray. Hiding it while its full-screen Space is still active would leave a black Space with no visible window.

BreakWindow continues to use the per-display simple-full-screen policy defined by ADR 0050.

## Consequences

ControlWindow provides standard macOS full-screen and top-edge hover controls.

BreakWindow can cover all displays without competing with a visible native-full-screen ControlWindow.

The window manager must perform hide and restore only on break-state boundaries, not on every snapshot update.

Closing a native-full-screen ControlWindow has an asynchronous exit-then-hide transition instead of the ordinary immediate hide.

Packaged smoke verification enters native full-screen, starts a break, waits until ControlWindow is hidden and every BreakWindow covers its display, then ends the break and verifies native-full-screen ControlWindow restoration. This combined readiness condition accounts for the asynchronous native-full-screen hide transition on macOS.
