# ADR 0019: AI uses derived summaries by default

## Status

Accepted

## Context

Future AI features may generate daily reports, work-pattern analysis, and personalized rest suggestions. The event-stream model can produce detailed local history, but sending raw event streams to AI providers would increase privacy exposure and is usually unnecessary for health advice.

## Decision

Cloud AI features will use derived summaries by default, not raw behavior events.

AI input may include data such as:

```json
{
  "date": "2026-08-07",
  "activeWorkTimeMinutes": 430,
  "guidedBreakMinutes": 35,
  "naturalBreakMinutes": 40,
  "longestContinuousWorkMinutes": 115,
  "skippedBreakCount": 4,
  "focusBlocks": [
    {
      "start": "09:30",
      "end": "11:20",
      "activeMinutes": 95
    }
  ]
}
```

AI input must not include by default:

- Raw keyboard or pointer activity events.
- Full raw timelines.
- Window titles.
- Browser URLs.
- File names.
- Screenshots.
- Typed content.

Future advanced context modes require separate user-facing decisions, settings, and explanations.

## Consequences

AI features can provide useful health guidance while maintaining the local-first privacy model.

The app needs a summary-generation layer that converts local event streams into minimized AI-ready inputs.
