# ADR 0013: Request sensitive permissions progressively

## Status

Accepted for future sensitive capabilities; V1 activity detection is narrowed by ADR 0026.

## Context

Future Restora capabilities may need sensitive system permissions. On macOS, permissions such as Accessibility and screen recording can feel sensitive because they may be associated with monitoring or control software.

Requesting permissions immediately on first launch would ask for trust before the user understands the product value or privacy boundary.

## Decision

Sensitive capabilities will use progressive permission requests.

V1 Smart Mode uses Electron system idle time and does not request Accessibility permission. The following flow applies when a future optional capability, such as screen-change or foreground-application detection, needs additional permission.

The first-run experience should:

- Show the settings surface and explain the product's local-first behavior.
- Explain the exact signal collected and what is not collected.
- Trigger the system permission request only after the user chooses to enable that optional capability.
- Provide a degraded mode if the user declines permission.
- Keep permission status and re-authorization actions visible in settings.

## Consequences

The product builds trust before asking for sensitive OS access.

Optional capabilities must degrade without breaking the core reminder loop.
