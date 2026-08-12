# ADR 0017: Cloud AI uses user-provided API keys

## Status

Accepted

## Context

Restora's later AI phases may generate health reports, usage insights, and personalized rest strategies. These capabilities could use cloud AI services, but routing all users through a Restora-managed backend would introduce operating cost, account complexity, data-processing responsibility, and trust concerns.

## Decision

Cloud AI features will use user-provided API keys.

V1 and V2 do not require cloud AI.

In Phase 3, users may optionally enable AI features by providing their own API key for a supported AI provider. Restora must make clear that:

- AI features are optional.
- API usage may incur costs from the user's provider account.
- The user can disable AI features at any time.
- The app should minimize data sent to the AI provider.
- Restora should send summaries or derived statistics rather than raw behavior event streams whenever possible.

Restora will not silently send local behavior data to a cloud AI provider.

## Consequences

This reduces backend complexity and gives advanced users more control.

The app must provide secure local API key storage, clear provider configuration, visible data-sharing explanations, and good failure handling for invalid keys, rate limits, and provider errors.
