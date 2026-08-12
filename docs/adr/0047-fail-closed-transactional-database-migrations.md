# ADR 0047: Back up database upgrades and fail closed on migration errors

## Status

Accepted

## Context

Restora retains a local behavior history until the user deletes it. A faulty or interrupted schema migration must not silently discard that history, and the application must not continue recording against a partially upgraded schema.

The timer, activity monitor, tray, and reminder services depend on a valid persistence layer. Starting them before migration succeeds could produce unpersisted state, repeated side effects, or incorrect projections.

## Decision

After acquiring the single-instance lock, startup opens the database but does not start application services. It inspects the schema version and applies the following gate whenever an existing profile requires migration:

1. Checkpoint the WAL so the live database has a clear persistence boundary.
2. Create a consistent pre-migration backup in a dedicated backup directory below Electron's user-data directory.
3. Retain only the two newest successful pre-migration backups.
4. Run the pending Drizzle SQL migrations transactionally where SQLite permits the migration operations to participate in a transaction.
5. Verify the resulting schema version and required tables before starting repositories and background services.

A fresh database does not create a meaningless pre-migration backup.

If backup creation, migration, or verification fails, startup fails closed. Restora does not start the timer, activity monitor, tray, reminders, projections, or ordinary renderer state.

Main displays a startup-safe native recovery dialog with three actions: retry startup, open the application data directory, or reset the application. Reset uses the existing Reset Application semantics and requires a second explicit confirmation. Restora never automatically restores a backup, deletes the live database, or resets the profile.

Failures are written only to the sanitized local diagnostic log described by ADR 0042.

## Consequences

Schema failures cannot silently produce new events or summaries against an invalid database.

The user retains a recent consistent database copy before each of the two latest upgrades.

Startup and migration integration tests need fixtures for success, backup failure, migration failure, verification failure, retry, and confirmed reset.

Recovery is intentionally conservative: restoring a backup remains a manual or support-assisted operation in V1.
