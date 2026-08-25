+# ADR 0060: Maximize the macOS control window without native full-screen

## Status

Accepted

## Context

ControlWindow uses a hidden-inset title bar. In macOS native full-screen, the system hides its traffic-light controls until the title bar is revealed, leaving no persistent restore affordance. A native full-screen ControlWindow also occupies a separate Space, which can interfere with the presentation of the synchronized simple-full-screen BreakWindow group.

## Decision

On macOS, ControlWindow is maximizable but not native-fullscreenable. The green traffic-light button therefore maximizes the window within its current Space and remains available to restore the previous size.

BreakWindow remains the only Restora window that enters full-screen mode. Its per-display simple-full-screen behavior continues to follow ADR 0050.

Windows and Linux retain their standard ControlWindow fullscreen capability.

## Consequences

Users can always switch the macOS control window between maximized and restored sizes using the familiar window control.

Starting a guided break from a maximized ControlWindow does not create a native-Space conflict with the full-screen BreakWindow group.

Packaged smoke verification starts from a maximized ControlWindow before checking per-display break coverage.

