# ADR 0024: Keep privileged capabilities out of the renderer

## Status

Accepted

## Context

Restora handles local behavior events, activity permissions, SQLite data, notifications, tray state, and operating-system lifecycle signals. Allowing renderer code to access Node.js, Electron primitives, or the database directly would enlarge the security boundary and couple the user interface to infrastructure.

Electron provides process isolation and a preload bridge so the renderer can request narrowly scoped operations without receiving general system access.

## Decision

Restora will use four runtime boundaries:

```text
React renderer
    -> typed preload API
Preload context bridge
    -> validated asynchronous IPC
Main application services
    -> ports
SQLite and platform adapters
```

The renderer owns presentation state and user interaction only. It must not access Node.js, SQLite, the filesystem, raw Electron APIs, or operating-system integrations.

All renderer windows use `contextIsolation: true`, `nodeIntegration: false`, and renderer sandboxing. Restora does not load remote application code into privileged windows.

The preload layer exposes explicit business operations such as loading settings, loading the Today Summary, starting a break, or subscribing to timer state. It must not expose `ipcRenderer`, generic channel send/invoke methods, filesystem primitives, or arbitrary database access.

The main process is the application composition root. It owns application services, event persistence, timer orchestration, platform adapters, permissions, notifications, tray behavior, and window lifecycle.

IPC is asynchronous. Requests and responses use shared serializable contracts, validate input at the main-process boundary, and validate the sender before privileged work is performed. Main-to-renderer subscriptions return an unsubscribe function and do not expose Electron event objects.

The domain package remains pure and has no dependency on Electron, React, IPC, SQLite, or operating-system APIs.

## Consequences

Renderer compromises have a smaller path to local data and system capabilities.

The preload API becomes a deliberate compatibility surface and requires contract tests.

Main-process application services and adapters can be tested without rendering React UI.

Some UI operations require additional IPC contracts instead of direct library access, but this makes ownership and failure handling explicit.
