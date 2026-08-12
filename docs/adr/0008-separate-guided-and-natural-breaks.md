# ADR 0008: Separate guided breaks from natural breaks

## Status

Accepted

## Context

Restora can observe two different kinds of rest in V1:

- A user completes a break through the app's guided break window.
- A user leaves the computer long enough that the app infers a natural break.

Both can be healthy rest, but they mean different things for product analytics and user feedback.

## Decision

V1 will count natural breaks in health statistics, but keep them distinct from guided breaks.

Derived statistics may include:

```ts
{
  guidedBreakSeconds: 1800,
  naturalBreakSeconds: 2400,
  completedGuidedBreakCount: 6,
  skippedBreakCount: 2
}
```

Interrupted guided breaks preserve their attempt duration separately but do not increase `guidedBreakTime` or completed guided-break count, as defined by ADR 0055.

User-facing health summaries may combine guided and natural break time when explaining total rest.

Product-effectiveness and adherence metrics must distinguish guided breaks from natural breaks.

## Consequences

Daily reports avoid unfairly telling the user they did not rest when they were actually away from the computer.

Future analytics can still evaluate whether Restora's prompts are effective, because guided completion and natural absence are not collapsed into one metric.
