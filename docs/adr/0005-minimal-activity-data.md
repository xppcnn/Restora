# ADR 0005: V1 records activity presence, not activity content

## Status

Accepted

## Context

Restora needs activity detection to calculate active work time and trigger break reminders. However, collecting content-level computer behavior would create unnecessary privacy risk and make the product feel like monitoring software.

## Decision

V1 will record only the minimum activity data needed to determine whether the user is actively using the computer and whether breaks are prompted, skipped, started, or completed.

V1 may record events such as:

```ts
{
  type: "activity_detected",
  source: "keyboard",
  at: "..."
}
```

V1 will not record:

- Specific key values.
- Mouse coordinate trails.
- Typed content.
- Window titles.
- Browser URLs.
- File names.
- Screenshots.

The privacy line for V1 is: Restora records that activity happened, not what the activity contained.

## Consequences

This reduces privacy risk and strengthens user trust.

Some future AI analysis will require explicit new decisions and user consent before adding richer data sources such as app usage, window context, or website categorization.
