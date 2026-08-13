# ADR 0050: Cover every display with one synchronized break window per display

## Status

Accepted

## Context

Restora's guided break must remain visible when the user works across multiple displays. One window stretched over the combined virtual desktop is unreliable because displays can have different origins, arrangements, resolutions, and scale factors.

Creating a separate break session per display would introduce duplicated countdowns and races between complete, skip, and escape actions. The display topology must remain presentation state while the break itself stays authoritative in Main.

## Decision

Whenever the domain enters `BREAKING`, whether after normal mode's grace period or immediately in strict mode, Main creates a BreakWindow group containing one frameless BrowserWindow for every display returned by Electron's screen API.

Each window is sized to its display's full bounds and enters real full-screen mode. On macOS, Restora uses simple full-screen so each display can be covered without creating native full-screen Spaces. On other platforms it uses the standard full-screen mode. Restora does not use kiosk mode, global input interception, or one oversized cross-display window. Application switching, shutdown, system shortcuts, and the explicit skip flow remain available.

The macOS bundle disables display safe-area compatibility mode after auditing the break renderer for edge-to-edge display, preventing a reserved strip above the full-screen content on Macs with a camera housing.

Every BreakWindow loads the same restricted renderer and preload entry points and subscribes to the same main-owned break snapshot. There is one countdown and one break session regardless of display count.

Break commands include the current `breakSessionId`. Main validates the ID and handles completion, skip, and escape commands idempotently. The first accepted transition updates the authoritative session; duplicate or stale commands from other windows have no effect. All windows then update or close together.

While a break is active, Main listens for display-added, display-removed, and display-metrics-changed events. It creates, destroys, or resizes only the affected windows and guarantees coverage of the resulting connected-display set.

## Consequences

The guided break is visible across the user's entire multi-display workspace.

Multi-display presentation cannot create duplicate rest records or independently advancing countdowns.

The application creates multiple renderer processes during breaks, increasing short-lived memory use and requiring explicit listener and window cleanup.

Manual acceptance must cover mixed scaling, nonrectangular display arrangements, display attach and detach, full-screen applications, and escape-path availability on every display.

Packaged smoke verification requires every break window to be visible, in the platform's selected full-screen mode, and equal to its target display bounds.
