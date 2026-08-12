# ADR 0048: Ask for login startup and launch quietly

## Status

Accepted

## Context

A break reminder only provides value when it runs consistently, so startup at login is important to sustained use. Registering a background login item without a clear first-run choice would reduce user trust, while revealing the full control window after every login would create unnecessary interruption.

The preference stored in SQLite can also diverge from macOS reality when the user disables the login item in System Settings or registration fails.

## Decision

First-run setup displays a clear "Start Restora after login" option. It is enabled by default but remains editable, and Restora does not call the platform registration API until the user completes setup.

The main process owns login-item registration behind a platform adapter. On macOS it uses Electron's supported login-item API and passes an explicit launch marker that distinguishes an operating-system login launch from an ordinary user launch.

A login-item launch starts application services and the tray without showing ControlWindow. An ordinary launch shows or focuses ControlWindow. The single-instance behavior in ADR 0046 still applies.

Settings loads both the persisted user preference and the actual operating-system registration status. When they diverge, Restora reports the real state and may offer to reapply the saved preference; it does not repeatedly overwrite an external system change in the background.

Registration failure is a non-fatal settings error. It is recorded in sanitized local diagnostics and does not prevent normal startup or manual use.

Reset Application removes the login-item registration before returning to first-run state.

## Consequences

Restora can run consistently without opening an unwanted window at each login.

The user makes an explicit, reversible choice before background startup is registered.

Startup parsing and platform-adapter tests must distinguish login launch, manual launch, second-instance reveal, external removal, registration failure, and reset.

V1 needs UI states for requested, enabled, disabled externally, and failed registration rather than a SQLite-only toggle.
