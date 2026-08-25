# ADR 0054: Require accumulated activity evidence to interrupt a break

## Status

Superseded by ADR 0059

## Context

Electron `powerMonitor` exposes system idle duration but not individual keyboard or pointer events. Restora therefore cannot identify the exact action that occurred during a guided break, and it should not request Accessibility permission or install global input hooks merely to classify V1 break outcomes.

The input used to start a guided break can remain visible in system idle time for several seconds. Treating one recent-input observation as interruption would also allow incidental pointer movement or media-key use to invalidate an otherwise completed break.

## Decision

V1 uses a fixed, runtime-only break-activity evaluator:

1. The first 5 seconds after guided-break start form an input buffer and contribute no activity evidence.
2. After the buffer, Main samples `powerMonitor.getSystemIdleTime()` once per second while the system is awake and unlocked.
3. A sample whose idle time is at or below 2 seconds contributes one second of activity evidence.
4. Activity evidence accumulates across the fixed guided-break countdown and does not need to be consecutive.
5. At 10 accumulated active seconds, the break is classified as interrupted. Otherwise it remains eligible for completion at the fixed deadline.

Crossing the threshold does not close the window early or extend the break. ADR 0053's fixed deadline remains authoritative, and the outcome is committed when that deadline is processed unless the user explicitly skips first.

Periodic idle samples and the running evidence counter are not persisted as behavior events. Restora persists only the normalized break outcome and the minimized provenance needed to explain which evaluator version produced it.

The 5-second buffer, 2-second recency threshold, 1-second sampling cadence, and 10-second accumulated threshold are fixed V1 domain constants. They are not user-configurable RestPolicy fields.

## Consequences

The launch click and isolated incidental input do not invalidate a guided break.

Sustained or repeated computer use can be distinguished from a low-activity break without collecting input content or requesting sensitive permissions.

Sampling can be delayed by process scheduling, so implementation must accumulate observed monotonic intervals rather than assume every callback represents exactly one second.

Tests must cover the input buffer boundary, delayed sampling, non-consecutive evidence, exact threshold crossing, lock and suspend, explicit skip before deadline, and no persisted raw samples.
