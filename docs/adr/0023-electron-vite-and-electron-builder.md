# ADR 0023: Use electron-vite with electron-builder

## Status

Accepted

## Context

Restora needs a TypeScript and React development workflow for Electron's main, preload, and renderer processes. It also needs a path to macOS packaging and trial signing first, followed later by distribution signing, notarization, Windows installers, and automatic updates.

Electron Forge provides an official integrated toolchain, but its Vite plugin is currently marked experimental. Restora benefits more from a Vite-native development setup and the established packaging and update support in electron-builder.

## Decision

Restora will use the following desktop toolchain:

- Electron as the desktop runtime.
- React and TypeScript for the renderer application.
- `electron-vite` for development, hot reload, and bundling of main, preload, and renderer code.
- `electron-builder` for application packaging, installers, code signing, and notarization.
- `electron-updater` for automatic updates when public release hardening begins.
- `pnpm workspace` for dependency and workspace management.

The initial desktop application must be generated with the electron-vite CLI rather than assembled manually:

```sh
pnpm create @quick-start/electron apps/desktop --template react-ts
```

The generated main, preload, renderer, TypeScript, and electron-vite configuration is the baseline. Project-specific architecture and security constraints are applied as explicit changes after generation.

Automatic updates are not part of the first V1 product loop. The packaging configuration should leave a clear path to macOS `dmg` and `zip` artifacts and later Windows NSIS installers without enabling update infrastructure prematurely.

ADR 0044 defines the local first-trial build and distribution workflow.

## Consequences

Development and release packaging have separate responsibilities. Business and domain code must not depend on either build tool.

The project does not follow Electron Forge's integrated path, so release configuration must be maintained directly in electron-builder.

Native dependencies must be rebuilt for the Electron runtime as part of installation or packaging.

The scaffold may contain defaults that do not satisfy Restora's final process boundaries, so generated code must still pass architectural and security review before it becomes the project baseline.
