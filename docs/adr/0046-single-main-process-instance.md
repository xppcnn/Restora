# ADR 0046: Run one authoritative main-process instance

## Status

Accepted

## Context

Restora keeps its timer, activity monitor, tray, reminders, and SQLite connection in the Electron main process. Two application instances for the same user profile could accumulate time twice, emit duplicate reminders, compete over windows and login-item behavior, and create unnecessary database contention.

Closing the ControlWindow hides the application rather than terminating it, so launching Restora again should make the existing process visible instead of creating another background owner.

## Decision

The main entry point calls `app.requestSingleInstanceLock()` before opening SQLite, running migrations, or starting application services. If the lock cannot be acquired, that process quits without initializing persisted or runtime state.

The authoritative process handles Electron's `second-instance` event. Under ordinary conditions it restores, shows, and focuses the singleton ControlWindow.

If a strict guided break currently owns the foreground flow, the existing process shows and focuses BreakWindow instead. A second launch cannot bypass, dismiss, or reset the active break.

Command-line arguments from later launch attempts are ignored in V1 because Restora has no deep links or file associations. They must not be forwarded to a renderer as unvalidated data.

## Consequences

Only one timer, activity monitor, tray service, notification scheduler, and main-owned SQLite connection can operate for the profile.

Reopening the application behaves as a reveal action and feels consistent with close-to-tray behavior.

Startup ordering must keep all persistent and background initialization after successful lock acquisition.

Future deep-link or file-open support will need validated second-instance command handling and a new security decision.
