# ADR 0010: V1 includes a lightweight Today Summary

## Status

Accepted

## Context

Restora V1 needs to show enough feedback for users to feel the value of rest reminders. At the same time, full analytics would pull Phase 1 toward later product phases such as health coaching, AI analysis, and habit dashboards.

## Decision

V1 will include a lightweight `Today Summary`, not a full analytics dashboard.

The V1 summary should show:

- Today's active work time.
- Today's total rest time.
- Completed guided break count.
- Skipped break count.
- Current timer state.
- Time until the next break.

V1 will not include:

- Weekly or monthly trend analysis.
- AI analysis.
- App usage rankings.
- Health scores.
- Complex charts.
- Contribution-style heatmaps.

## Consequences

Users can understand whether Restora helped them rest today without expanding the MVP into a full quantified-self product.

The event model still supports richer analytics later, but V1 UI remains focused.
