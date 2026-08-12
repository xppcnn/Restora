# ADR 0051: Exclude user-paused intervals from statistics

## Status

Accepted

## Context

The user can deliberately pause Restora. Treating that time as idle or rest would invent behavior while observation is disabled. Treating it as unknown would conflate an intentional product choice with unobserved downtime caused by shutdown, crash, or signal failure.

Completely omitting pause boundaries would prevent projections from explaining gaps and could cause future analysis to include paused time in daily denominators.

## Decision

Paused is a first-class user-controlled state. Entering it stops all three capabilities together:

- Work-time accumulation.
- Activity detection.
- Every reminder channel.

Main closes the current observed activity segment and persists a `pause_started` behavior event. Resume persists `pause_ended` before restarting activity observation. These events contain timing and reason metadata only; they do not contain activity content.

The interval between matching pause boundaries is explicitly excluded. It contributes zero duration to work, guided rest, natural rest, idle, unknown time, and break-adherence denominators. No natural break is inferred from its duration.

The current work-cycle progress is preserved at pause start and continues from that progress after resume.

V1 offers one pause form: pause until the user manually resumes. It does not provide timed presets or automatic resume. The current pause state is persisted as application state. Relaunch and login startup restore that state without starting activity detection or reminder scheduling; tray and control surfaces remain available for an explicit resume action.

Today projections retain paused coverage as display metadata while excluding it from activity-ratio denominators. The chart renders a labeled paused gap distinct from an unknown gap. Raw pause events are not sent to the renderer.

## Consequences

User-requested non-observation is not misrepresented as rest, inactivity, or a system failure.

Long pauses do not reset the current work cycle, so the next resume continues the user's previous progress.

Restora cannot silently resume observation after a timer expires, but a user who forgets to resume will receive no reminders until they act.

Projection and chart contracts need a paused-coverage field even though paused duration is excluded from health and activity totals.

Tests must cover pause and resume across bucket boundaries, midnight, restart, long elapsed pauses, and exclusion from every affected aggregate.
