# ADR 0004: Strict mode is strong reminder, not system lockdown

## Status

Accepted

## Context

Restora includes a strict reminder mode for users who want stronger rest enforcement. The product must define how forceful this mode can be without damaging user trust or creating unsafe interruptions during urgent work, calls, demos, or system tasks.

## Decision

V1 strict mode will be a strong reminder mode, not a system lockdown mechanism.

Strict mode may:

- Show a break window on every connected display as defined by ADR 0050.
- Keep the break window above normal app windows.
- Hide ordinary close affordances during the break countdown.
- Automatically exit when the break finishes.

Strict mode must still provide an explicit escape path, such as skipping the current break with confirmation or using a deliberate long-press action.

Strict mode will not:

- Create an impossible-to-close window.
- Intercept system-level shortcuts.
- Prevent app switching, shutdown, or emergency user control.
- Use macOS kiosk mode or intercept the menu bar, Dock, or system shortcuts.

## Consequences

Restora can support users who want stronger nudges while preserving user agency and trust.

The break window implementation must support a deliberate escape flow and record skipped strict-mode breaks as behavior events. ADR 0052 defines the following work-cycle transition.
