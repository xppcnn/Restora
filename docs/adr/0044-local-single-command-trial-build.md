# ADR 0044: Build the first trial package locally with one command

## Status

Accepted

## Context

Restora needs a repeatable way to produce its first signed Apple Silicon trial package. A hosted release workflow would additionally require CI runner selection, signing-secret management, artifact publication, and release permissions before automated distribution provides V1 value.

Automatic updates and a public update feed are already outside the first product loop. The local packaging path should still be deterministic enough that a later CI workflow can invoke the same commands rather than reproduce release logic.

## Decision

The repository exposes a root `pnpm release:mac` command. It performs the production build, rebuilds and verifies native Electron dependencies, runs the packaged-app smoke checks required by the release path, and asks `electron-builder` to create a signed macOS 13+ Apple Silicon (`arm64`) DMG.

The command creates a local artifact only. It does not upload the DMG, create a hosted release, publish update metadata, or contact an update service.

Signing credentials and generated artifacts remain outside Git. Output directories and local signing files are covered by ignore rules without adding secret-shaped placeholder files to the repository.

V1 does not configure `electron-updater`, an update feed, or an automated GitHub Actions release workflow. Public release hardening may move orchestration into CI, but CI must call the repository-owned build and verification commands instead of duplicating them.

## Consequences

The first trial avoids remote release infrastructure and CI credential management.

A developer with the required local signing identity must produce each trial build manually.

The stable root command provides a migration path to CI and keeps release behavior reproducible.

Trial package distribution and version announcements are manual, and users are not updated automatically.
