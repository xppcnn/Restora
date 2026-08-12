# ADR 0043: Target macOS 13 arm64 for the first trial

## Status

Accepted

## Context

Restora's first trial needs reliable system notifications, Electron lifecycle integration, and a packaged native `better-sqlite3` module. Supporting Apple Silicon, Intel, and Universal artifacts at once would multiply native-module, signing, packaging, and acceptance-test combinations before the product loop is validated.

Current Electron releases have also raised their macOS baseline. Restora should not preserve an older Electron runtime solely to support operating-system versions that are outside the initial trial audience.

System notifications must be tested from a signed application on the pinned Electron runtime. Treating all signing work as public-release-only would leave a core reminder channel unverified during the trial.

## Decision

The first V1 trial supports macOS 13 Ventura or later on Apple Silicon (`arm64`) only.

The project pins an explicitly tested stable Electron version. Electron is not advanced through an unconstrained dependency range. An upgrade is accepted only after development and packaged-app checks pass for the native database module, migrations, notifications, tray behavior, lifecycle observation, and both renderer/preload entry points.

The small-scope trial build includes the application signing needed to exercise system notifications on the pinned runtime. Public distribution signing, notarization, and release credential automation remain part of release hardening.

Intel (`x64`) and Universal macOS artifacts are deferred until public release hardening. Windows remains deferred as described by ADR 0012.

## Consequences

The first trial has one native architecture and a smaller packaging and acceptance-test matrix.

Users on Intel Macs or macOS 12 and earlier cannot run the first trial build.

Electron upgrades become deliberate compatibility changes rather than routine floating dependency updates.

Signing setup is needed earlier than originally described by ADR 0011, while notarization and multi-architecture distribution can still wait.
