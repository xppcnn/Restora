# ADR 0011: Split Phase 0 foundation from release hardening

## Status

Accepted

## Context

The initial roadmap listed desktop packaging, signing, auto-update, startup behavior, tray, notifications, permissions, and SQLite as Phase 0. These are all important, but not all are equally necessary to validate the V1 product loop.

## Decision

Phase 0 will be split into development foundation and release hardening.

The V1 development foundation includes:

- Electron and React project structure.
- Main-process and renderer-process communication.
- Local SQLite storage.
- System tray.
- System notifications.
- Background running.
- macOS local development support.

Small-scope trial readiness includes:

- macOS packaging for the supported trial architecture.
- The application signing required to validate system notifications with the pinned Electron runtime.
- Basic permission explanations.
- Minimal crash and log support.

Public release hardening includes:

- Distribution signing and notarization.
- Additional macOS architectures and Universal packaging.
- Automatic updates.
- Windows packaging.
- Polished `.dmg` and `.exe` release flows.

## Consequences

The project can validate the core break-reminder value sooner while still recognizing packaging and distribution as mandatory before public release.

Windows support and auto-update should not block the first usable local macOS build.

ADR 0043 defines the initial macOS version, architecture, and runtime-pinning details.
