# ADR 0033: Recover short restart gaps without classifying unknown time

## Status

Accepted

## Context

Restora can be closed normally, terminated by the operating system, or crash while a work cycle is in progress. The application cannot know whether the user worked or rested while it was not observing the computer.

Always preserving a stale cycle can cause an immediate reminder after an overnight restart. Always treating downtime as rest would create unsupported health data.

## Decision

On shutdown or the last reliable observation, Restora closes the current observed activity segment and persists accumulated work-cycle progress.

On restart:

- An unobserved application gap is classified as `unknown` and contributes neither work nor rest duration.
- If the gap is shorter than the natural-break threshold, the previous accumulated work-cycle progress is restored and resumes after a new active observation.
- If the gap reaches the natural-break threshold, the work cycle is reset for reminder ergonomics, but the gap is not recorded as a natural break.
- If authoritative lifecycle events establish a lock or suspended interval before shutdown, that observed interval may follow the normal natural-break rules.
- An incomplete segment ends at the last reliable observation or persisted progress boundary; it is never extended through the gap.

The recovery decision and reason are recorded as application lifecycle or work-cycle events so projections can explain why progress resumed or reset.

## Consequences

Restora avoids claiming knowledge about time when it was not running.

Short restarts do not erase reminder progress, while long or overnight restarts do not immediately trigger a stale reminder.

Natural-break duration and cycle-reset behavior can differ: an unknown long gap may reset the cycle without increasing rest statistics.
