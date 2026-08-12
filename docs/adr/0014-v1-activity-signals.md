# ADR 0014: V1 activity detection uses keyboard and pointer presence signals

## Status

Superseded by ADR 0026.

## Context

Restora can potentially use multiple signals to determine whether the user is actively using the computer, including pointer activity, keyboard activity, and screen content changes.

Screen content monitoring may improve accuracy for passive computer use, such as reading or watching, but it introduces much higher privacy sensitivity and implementation complexity.

## Decision

This direct-input approach is no longer used by V1. ADR 0026 replaces it with system idle-time observation through Electron `powerMonitor`.

V1 may detect:

- Keyboard activity presence.
- Mouse activity presence.
- Touchpad activity presence.

V1 will not monitor screen content changes.

The activity detector records that activity occurred, not exact keys, typed content, pointer paths, clicked coordinates, screenshots, window titles, or visible screen content.

## Consequences

The V1 detection model is accurate enough for a break reminder while keeping the privacy boundary simple.

Some passive computer usage may be misclassified as idle in V1. Future versions can revisit additional optional signals with explicit consent.
