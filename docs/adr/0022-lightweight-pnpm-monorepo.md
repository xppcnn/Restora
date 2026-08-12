# ADR 0022: Use a lightweight pnpm monorepo

## Status

Accepted

## Context

Restora V1 is a single Electron desktop application, but the product roadmap may later add a web dashboard, synchronization service, and optional AI capabilities. The platform-independent domain model should also remain separate from Electron, React, SQLite, and macOS APIs.

A monorepo can make those ownership boundaries explicit from the beginning, but a task runner and many small packages would add unnecessary V1 complexity.

## Decision

Restora will use a lightweight monorepo managed by `pnpm workspace`.

The initial structure will contain only the applications and packages needed by V1:

```text
Restora/
├── apps/
│   └── desktop/
├── packages/
│   ├── domain/
│   └── shared-types/
├── docs/
├── package.json
└── pnpm-workspace.yaml
```

`packages/domain` contains pure platform-independent behavior such as `RestPolicy`, timer state transitions, behavior event definitions, and summary derivation rules. It must not depend on Electron, React, SQLite, or operating-system APIs.

`packages/shared-types` contains stable contracts that are genuinely shared across process or package boundaries, such as typed IPC messages. It must not become a general-purpose utilities package.

Desktop-only implementation remains in `apps/desktop`, including Electron main and renderer code, SQLite adapters, system tray behavior, notifications, permissions, activity detection, and macOS integration.

V1 will not create placeholder web, server, sync, or AI packages. A package is introduced only when it has real ownership and at least one current consumer; code moves into a shared package when a second runtime needs it or the platform-independent boundary is already established by the domain design.

V1 will not adopt Nx or Turborepo. Standard `pnpm` workspace scripts are sufficient until build orchestration or caching becomes a demonstrated need.

## Consequences

The domain boundary is visible and enforceable from the first implementation while keeping the initial toolchain small.

Electron packaging and native dependencies remain owned by the desktop application instead of leaking into shared packages.

The repository can add web and service applications later without restructuring its root layout.

Developers must resist premature package splitting and keep package dependency direction explicit.
