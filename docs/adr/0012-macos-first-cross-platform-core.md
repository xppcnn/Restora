# ADR 0012: Build macOS-first while keeping the core cross-platform

## Status

Accepted

## Context

Restora is planned as a desktop app for macOS and Windows. Electron provides a cross-platform shell, but OS integrations such as activity detection, lock/sleep detection, notifications, tray behavior, startup items, and permissions differ substantially across platforms.

## Decision

V1 development and the first small-scope trial will be macOS-first. ADR 0043 defines the initial operating-system and processor-architecture support boundary.

The core domain layer must remain platform-independent:

- Timer state machine.
- `RestPolicy`.
- Event model.
- Event store contract.
- Today Summary derivation.

Platform-specific behavior will sit behind adapter interfaces, especially for activity detection and system lifecycle detection.

Windows support is deferred to release hardening or V1.1.

## Consequences

The project can validate the product loop faster in the developer's current macOS environment.

The architecture must avoid leaking macOS concepts into the domain model or UI copy that should remain cross-platform.
