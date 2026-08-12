# ADR 0040: Render projected activity buckets with Recharts

## Status

Accepted

## Context

The Today workspace needs a responsive 24-hour activity distribution similar to the supplied reference. Rendering directly from raw behavior events in React would duplicate projection logic, expose more local detail across IPC, and couple chart behavior to event schema changes.

A custom SVG implementation would recreate responsive sizing, axes, tooltips, and accessibility behavior already provided by a focused React chart library. A larger general analytics engine is unnecessary for one V1 chart.

## Decision

The main process projection layer produces 15-minute local-day buckets:

```ts
type ActivityBucket = {
  minuteOfDay: number
  interactiveRatio: number
  idleRatio: number
  guidedRestRatio: number
  naturalRestRatio: number
  unknownRatio: number
}
```

The renderer receives only this query DTO and uses Recharts to render a responsive area-and-line visualization.

The x-axis covers the local day from 0 through 24 hours. The main line and area represent the share of each bucket classified as interactive activity. Guided and natural rest are shown as distinct interval annotations. Unknown data creates a visual gap rather than being interpolated or treated as zero activity.

Tooltips identify the local interval, classification, and applicable confidence. Colors come from semantic theme tokens. Unnecessary entry animation is disabled, reduced-motion preference is respected, and Recharts accessibility support remains enabled.

The renderer does not query raw behavior events to construct the chart.

## Consequences

Chart input is privacy-minimized, stable, and easy to snapshot-test independently of event storage.

Fifteen-minute buckets deliberately trade fine detail for a readable V1 overview.

Recharts becomes a renderer dependency and must be checked for theme, resize, tooltip, and accessibility behavior in the Electron window.
