# ADR 0020: AI strategy changes require user confirmation

## Status

Accepted

## Context

Future AI features may notice patterns such as skipped breaks, late-night work, or unusually long continuous work sessions. The AI could recommend changes to the user's rest policy, but automatically changing that policy would affect the user's working rhythm and could feel especially intrusive in strict mode.

## Decision

AI may suggest rest-policy changes, but it must not apply them automatically by default.

For example, AI may suggest:

```text
You skipped your last five 5-minute breaks. Try 3-minute micro-breaks?
```

The user must explicitly choose to apply the suggestion.

Possible actions include:

- Apply suggestion.
- Ignore.
- Remind later.

Automatic application of AI suggestions may only exist as a future explicit opt-in setting, such as:

```ts
autoApplyAiSuggestions: true
```

## Consequences

Restora can become proactive without making users feel that the app is silently changing their workflow.

AI recommendation flows must distinguish between suggested policy changes and confirmed policy changes.
