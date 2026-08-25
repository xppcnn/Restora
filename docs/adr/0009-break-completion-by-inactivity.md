# ADR 0009: Break completion is determined by inactivity and minimum duration

## Status

Superseded by ADR 0059

## Context

Restora needs to decide when a guided break has been completed. Stronger verification methods such as camera checks, posture detection, or proof-of-rest would add privacy risk, permission friction, and product unpleasantness.

## Decision

V1 guided break completion will be based on break duration and low computer activity.

Rules:

- When the user starts a guided break, the timer enters `BREAKING`.
- The break countdown runs for the configured break duration.
- If there is little or no keyboard/mouse activity during the break, the app records `break_completed` when the countdown ends.
- If the user continuously uses the keyboard or mouse during the break, the app records `break_interrupted`.
- If the user deliberately exits early, the app records `break_skipped`.
- Observed lock-screen and sleep intervals count toward guided-break time as defined by ADR 0056.

ADR 0052 defines that an intentional skip starts the next work cycle without adding rest duration.

ADR 0053 defines the fixed countdown and the post-completion or post-interruption cycle transition.

V1 will not use camera, posture, biometric, or proof-of-rest detection.

## Consequences

The rest experience remains privacy-preserving and low-friction.

Break completion means the user stopped continuous computer interaction for the required duration, not that Restora medically verified rest quality.
