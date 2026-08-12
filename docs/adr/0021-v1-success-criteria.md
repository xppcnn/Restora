# ADR 0021: V1 success is measured by sustained background use

## Status

Accepted

## Context

Restora V1 can be judged by implementation completeness, but feature completion alone does not prove product value. A break reminder must be helpful enough that users allow it to keep running in the background.

## Decision

V1 product success will be measured by sustained use and rest adherence, not just feature completion.

Target product signals include:

- The user keeps Restora installed and running for 7 consecutive days.
- The user completes at least 3 guided breaks per day.
- Break skip rate stays at or below 50%.
- The user does not disable background running.
- The user is willing to enable startup at login.

Engineering completion signals include:

- Stable background operation.
- Accurate active work time accumulation.
- Reliable break prompts.
- Local event recording.
- Today Summary generation.

## Consequences

The V1 roadmap should prioritize the quality of the always-running reminder loop over secondary features.

Annoyance, trust, and reliability are product-critical metrics, not polish details.
