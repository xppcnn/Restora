# ADR 0002: Break reminders are based on active work time

## Status

Accepted

## Context

Restora needs a clear definition of "work time" for V1. A simple timer could treat elapsed wall-clock time as work time, but that would incorrectly count time when the user has left the computer, locked the screen, or the machine is asleep.

## Decision

V1 break reminders will be based on active work time, not wall-clock time.

The app enters or remains in `WORKING` when recent keyboard or mouse activity is detected. After a configured idle threshold with no activity, the app enters `IDLE`.

Time spent in `IDLE`, locked screen, sleep, or system suspend states does not count toward active work time. When the user returns from those states, the app resumes counting from the previous active-work total instead of backfilling the elapsed wall-clock gap.

## Consequences

Break prompts better match real computer use and avoid surprising the user after they return from being away.

This requires reliable activity detection and explicit handling for idle, lock, sleep, and resume events.
