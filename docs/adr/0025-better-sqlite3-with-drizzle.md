# ADR 0025: Use better-sqlite3 with Drizzle in the main process

## Status

Accepted

## Context

Restora needs reliable local persistence for behavior events, settings, schema versions, and derived summaries. Database access must remain outside the renderer and behind domain-facing repository contracts.

Node's built-in `node:sqlite` reduces native dependency work but remains a release-candidate API. `better-sqlite3` is mature, supports transactions and Electron builds, and matches Restora's low-volume serialized workload. Drizzle adds typed schema definitions and versioned SQL migrations without becoming part of the domain model.

## Decision

Restora will use SQLite through `better-sqlite3` and Drizzle ORM.

The main process owns one application database connection. Renderer and preload code never import the database driver or Drizzle.

Drizzle schema definitions and generated SQL migrations belong to the desktop infrastructure layer. Migrations run before timer, tray, activity, and window services begin normal operation. A migration failure prevents normal startup and surfaces a recoverable diagnostic state instead of continuing against an unknown schema.

The database file is stored below Electron's `app.getPath('userData')`. Startup configures at least:

- WAL journal mode.
- Foreign-key enforcement.
- A finite busy timeout.

The domain and application layers depend on contracts such as `EventStore` and `SettingsRepository`. Drizzle records are mapped to domain values at the infrastructure boundary.

`better-sqlite3` is a native dependency. The project pins a tested Electron and driver combination, rebuilds native dependencies for Electron during install or packaging, and includes a packaged-app database smoke test.

## Consequences

Queries, transactions, and migrations are explicit and type checked while domain code remains independent of the storage implementation.

Database work is synchronous in the main process. V1 queries must remain bounded and small; expensive future projections move to a worker or background job when measurements demonstrate a need.

Electron upgrades require compatibility verification for the native database module before dependency versions are advanced.
