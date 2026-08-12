# ADR 0030: V1 assumes a stable local time zone

## Status

Accepted

## Context

Restora uses wall-clock timestamps to build daily and hourly distributions. Preserving the event-local time zone across travel, daylight-saving transitions, and later time-zone changes would require additional event metadata and projection rules.

V1 is a local-first reminder product and does not need travel-aware analytics.

## Decision

V1 stores behavior event time as UTC epoch milliseconds and derives calendar dates and time-of-day buckets using the device's local time zone.

V1 does not persist an IANA time-zone identifier or UTC offset on every event. It assumes the user's relevant history is interpreted in a stable local time zone.

Activity segments that cross local midnight are split between the two local calendar days when projections are built.

Changing the device time zone may cause historical events to appear under a different local date or hour. Correcting or preserving history across travel and time-zone changes is outside V1.

## Consequences

Daily distribution logic and the event envelope stay small.

V1 cannot promise travel-aware historical placement. If multi-device sync or travel-aware analytics is introduced later, time-zone provenance must be added as a versioned event capability.
