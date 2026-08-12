# Restora

Restora is a local-first macOS break reminder. It uses system idle and lifecycle signals without recording keystrokes, pointer coordinates, window titles, URLs, filenames, or screen content.

## Requirements

- macOS 13 or newer on Apple Silicon
- Node.js 22
- pnpm 10

## Development

```bash
pnpm install
pnpm dev
```

The development command rebuilds `better-sqlite3` for the pinned Electron runtime before launching the app.

## Verification

```bash
pnpm test:run
pnpm typecheck
pnpm lint
pnpm build
```

The test suite uses Vitest and React Testing Library. It intentionally does not use Playwright.

## macOS Trial Build

```bash
pnpm release:mac
```

The release command rebuilds native dependencies for Electron, creates an unpacked arm64 app, launches it against a temporary profile for a packaged smoke test, and then creates the DMG. electron-builder signs with an available Developer ID Application identity; without one, it reports that the local trial artifact is unsigned.

## Local Data

Settings, behavior events, runtime checkpoints, projections, and bounded sanitized diagnostics stay under Electron's local `userData` directory. Restora V1 has no account, sync, analytics upload, automatic crash upload, AI integration, or API key storage.

Product decisions and domain vocabulary live in [`docs/`](docs/) and [`CONTEXT.md`](CONTEXT.md).
