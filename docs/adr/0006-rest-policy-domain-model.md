# ADR 0006: Use RestPolicy instead of PomodoroConfig

## Status

Accepted

## Context

Restora V1 may offer familiar timer presets that look similar to pomodoro-style workflows. However, the long-term product direction is broader than pomodoro timing: it may include sedentary reminders, eye protection, night-work guidance, personalized strategies, and AI health recommendations.

## Decision

The product may expose simple timer presets in the V1 UI, but the domain model will use `RestPolicy` rather than `PomodoroConfig`.

A V1 `RestPolicy` includes:

```ts
{
  workDurationSeconds: 2700,
  breakDurationSeconds: 300,
  mode: "normal",
  idleThresholdSeconds: 180,
  gracePeriodSeconds: 90
}
```

UI presets may include:

- 25 minutes work / 5 minutes break.
- 45 minutes work / 5 minutes break.
- 60 minutes work / 10 minutes break.
- Custom durations.

## Consequences

The V1 product remains familiar and easy to configure while preserving a domain vocabulary that can grow into a broader health assistant.

Future policy dimensions can be added without renaming the core configuration concept.
