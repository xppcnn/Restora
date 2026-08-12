# ADR 0041: Retain local behavior history until the user deletes it

## Status

Accepted

## Context

Future habit analysis benefits from longitudinal behavior history, and V1 events intentionally exclude activity content such as keys, text, URLs, file names, window titles, and screenshots. Automatic short retention would discard the product's future analytical value, while indefinite invisible retention would weaken user control.

SQLite deletion also requires care because deleted pages and WAL files may retain recoverable bytes until storage is compacted or truncated.

## Decision

V1 retains minimized local behavior events until the user explicitly deletes them. It does not apply an automatic 30-, 90-, or 365-day expiration policy.

Settings provides two separate destructive operations:

- **Clear History** deletes behavior events, activity segments, projections, and projection checkpoints while preserving current settings.
- **Reset Application** deletes history and user settings, removes Restora's login-item registration, and returns Restora to its first-run state. Future secure credentials must also be removed from operating-system secure storage.

Both operations require explicit confirmation and clearly state that deletion cannot be undone.

History deletion runs as a coordinated database operation, checkpoints and truncates WAL data, compacts the database as appropriate, and rebuilds empty projections. The UI reports success only after the complete operation finishes.

Settings shows that data remains on the device and reports approximate local database usage. Export and automatic retention controls are outside V1.

Before collecting foreground-application or screen-related signals, Restora must revisit retention and deletion behavior for those higher-sensitivity event types.

## Consequences

V1 preserves enough longitudinal history for later local analysis without collecting activity content.

Users have explicit control over local history and complete application state.

Database clearing is more involved than deleting rows and requires destructive-operation integration tests.
