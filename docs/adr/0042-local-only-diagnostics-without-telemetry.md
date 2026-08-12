# ADR 0042: Keep V1 diagnostics local and disable remote telemetry

## Status

Accepted

## Context

Restora's product promise is local-first and it observes personal work and rest behavior. Automatic analytics or crash uploads before the product has established a clear consent model would conflict with that trust boundary. The application still needs enough diagnostics to investigate startup, migration, native-module, lifecycle, and reminder failures during V1 trials.

## Decision

V1 uses capped local logs and optional local Electron crash dumps. It does not integrate Sentry, PostHog, another analytics SDK, or an automatic crash-upload endpoint.

Local structured logs may include application version, platform version, stable error codes, migration identifiers, state-transition reasons, adapter lifecycle, and window lifecycle. They must not include behavior-event payloads, activity timelines, database rows, API credentials, typed content, URLs, window titles, screenshots, or unnecessary absolute file paths.

Log files rotate and have a bounded total size. Renderer failures are reduced to a sanitized error summary before crossing a narrow diagnostic IPC boundary; the renderer does not receive a generic privileged log writer.

Electron crash reporting, if enabled for V1 diagnostics, uses `uploadToServer: false`. Crash dumps remain local and are never sent automatically.

Settings provides an explicit Export Diagnostics action. Before writing an archive, the interface lists its contents. The archive contains only version and platform metadata, sanitized logs, and an explicitly selected crash dump. It excludes the SQLite behavior database by default.

Any future remote telemetry or crash reporting requires a separate product decision, explicit opt-in, data minimization, and a prohibition on uploading the raw behavior event stream.

## Consequences

V1 preserves the local-first trust boundary and has no hidden outbound diagnostic traffic.

Trial debugging requires the user to export and share diagnostics manually.

Log redaction, rotation, diagnostic export, and local crash configuration require dedicated tests.
