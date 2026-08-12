# ADR 0016: Screen change detection is for passive activity, not content understanding

## Status

Accepted

## Context

Future versions of Smart Mode may use screen changes to improve activity detection. This can help avoid misclassifying passive computer use as idle, but it is privacy-sensitive if implemented as content monitoring or screenshot analysis.

## Decision

Future screen-related activity detection will be framed as screen change detection, not screen content monitoring.

The purpose is to infer whether passive computer use may still be active, such as:

- Reading documents with little keyboard or pointer activity.
- Watching educational videos, meetings, or livestreams.
- Reading long pages with occasional visible changes.

Screen change detection must not be used to:

- Identify screen text.
- Analyze webpage content.
- Determine which file the user is viewing.
- Store screenshots.
- Upload screen images.
- Perform content-level AI analysis.

The domain capability should be named `screenChangeDetection`.

## Consequences

Future Smart Mode can become more accurate for passive work without crossing into content surveillance.

Any implementation must preserve the distinction between detecting that the screen changed and understanding what was on the screen.
