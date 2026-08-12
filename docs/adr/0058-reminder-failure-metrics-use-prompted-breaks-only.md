# ADR 0058: Measure reminder failures from prompted breaks only

## Status

Accepted

## Context

Restora supports both threshold-prompted guided breaks and user-initiated guided breaks. A user may experiment with Immediate Break and then interrupt or skip it without having ignored a system reminder.

Combining those outcomes in homepage interruption and skip counts would make reminder-effectiveness metrics depend on how often the user voluntarily opens the break experience.

## Decision

Every guided-break start and outcome retains its origin as `prompted` or `user_initiated`.

Today Summary's interrupted-break and skipped-break counts include `prompted` outcomes only. Reminder adherence and system-reminder skip rate likewise use only prompted guided breaks in their numerator and denominator.

Completed user-initiated guided breaks still contribute to total completed guided-break count and guided-rest duration as defined by ADR 0057.

Interrupted and skipped user-initiated outcomes remain visible in detailed rest history with their source, but they do not appear as homepage reminder failures.

## Consequences

Homepage failure metrics reflect the effectiveness of Restora's prompts rather than voluntary break experiments.

Completed-rest totals and reminder-effectiveness totals intentionally use different origin filters, so their labels and projection tests must make the distinction explicit.

Event and projection schemas must preserve origin for every guided-break session and outcome.
