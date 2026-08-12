# ADR 0045: Fix the application identity and version source

## Status

Accepted

## Context

macOS associates installed applications and capabilities such as notification authorization, login items, signing, data directories, and future updates with a stable application identity. Changing that identity after trials begin can make an upgrade appear to be a different application.

A monorepo can also accumulate multiple package versions unless one location is authoritative. Divergent application, artifact, diagnostic, and update versions would make migration and support behavior difficult to reason about.

## Decision

Restora uses the following stable identity:

- Product name: `Restora`.
- macOS Bundle ID and electron-builder `appId`: `com.weiliangxu.restora`.
- Desktop workspace package name: `@restora/desktop`.

The root `package.json` version is the single source of the distributable application version. Desktop package metadata, Electron runtime reporting, diagnostics, DMG naming, and future release tooling read or receive that value during the build; they do not maintain independent release versions.

V1 does not register a custom URL scheme, deep-link protocol, or file association. Those capabilities require a separate use case and compatibility decision.

## Consequences

Notification permission, login-item registration, signing, local application data, and future update behavior share one durable identity.

Release tooling must explicitly propagate the root version into the desktop build and verify the packaged application's reported version.

Changing the Bundle ID after trial distribution is a migration and release decision, not a cosmetic rename.

Future account callbacks, deep links, or file-open workflows cannot assume that a protocol already exists.
