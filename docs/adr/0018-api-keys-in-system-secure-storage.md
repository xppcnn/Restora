# ADR 0018: Store API keys in system secure storage

## Status

Accepted

## Context

Future optional cloud AI features may require users to provide their own AI provider API keys. These keys can create cost exposure if leaked and should not be treated as ordinary application data.

## Decision

User-provided API keys will not be stored in SQLite as plaintext.

API keys must be stored in OS secure storage:

- macOS: Keychain.
- Windows: Credential Manager.
- Linux, if supported later: Secret Service or libsecret.

SQLite may store non-secret metadata such as:

```ts
{
  aiProvider: "openai",
  aiEnabled: true,
  keyRef: "restora.ai.openai"
}
```

SQLite must not store:

```ts
{
  apiKey: "sk-..."
}
```

## Consequences

This reduces the risk of accidental credential disclosure through database export, logs, support bundles, or local file inspection.

AI provider configuration needs a secure-storage adapter in addition to the ordinary settings store.
