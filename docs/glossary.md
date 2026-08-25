# Glossary

## Local-first

The product works without an account or cloud service. In V1, sensitive usage and health data remains on the user's device by default.

## Clear History

A destructive user operation that removes behavior events, projections, and checkpoints while preserving current settings.

## Reset Application

A destructive user operation that removes local history and settings and returns Restora to its first-run state.

## Behavior event

A timestamped fact about what happened in the app or on the computer, such as a work session starting, user activity being detected, a break prompt being shown, or a break being skipped.

## Event envelope

The common persisted fields surrounding a typed behavior-event payload: local sequence, unique event ID, event type, wall-clock timestamp, and payload schema version.

## Event sequence

A SQLite-assigned increasing integer that defines canonical local event replay order independently of wall-clock time.

## Event stream

The ordered list of behavior events. Restora uses this as the source of truth for deriving statistics and future insights.

## Hybrid persistence

A model where immutable behavior facts use an event stream, current configuration uses ordinary settings tables, and derived state uses rebuildable projections.

## Aggregate

A calculated summary derived from events, such as today's total work time, total break time, or number of completed breaks.

## Projection

A query-friendly state or summary derived deterministically from behavior events and applicable configuration.

## Projection checkpoint

A persisted projection snapshot used to avoid replaying the complete event history. It is an optimization and can be discarded and rebuilt.

## Break reminder

The V1 product surface: a local desktop tool that reminds the user to rest after a configured work duration.

## Active work time

Estimated time during which the user is using the computer. V1 derives it from interactive activity; future versions may add separately identified passive-inferred activity. It excludes idle, lock-screen, sleep, suspend, and unknown periods.

## Wall-clock time

Elapsed real-world time. Restora does not treat wall-clock time as work time when the user is idle or away from the computer.

## Monotonic time

Process-local time that moves forward independently of wall-clock corrections. Restora uses it to calculate elapsed runtime duration, not to timestamp persisted events.

## Dual-clock strategy

The lightweight use of wall-clock time for event placement and monotonic time for elapsed durations. It is not a separate synchronization service.

## Local day

A calendar day interpreted in the device's current local time zone. V1 does not preserve historical placement across time-zone changes.

## Idle

A state where no qualifying user activity has been detected for a configured threshold. Idle time is not counted toward active work time.

## Break required

A timer state reached when the configured active-work duration has been met but the user has not yet entered a break.

## Grace period

A short delay between `BREAK_REQUIRED` and the interruptive break window. In normal mode, this gives the user a brief chance to finish immediate input before the app interrupts.

## Strict mode

A reminder mode where Restora may immediately enter the break window once a break is required, without the normal grace period.

## Strong reminder

A high-interruption reminder pattern such as a full-screen, always-on-top break window. It increases friction but does not remove user control.

## Escape path

An intentional way for the user to leave a strict break, such as a confirmed skip or deliberate long-press action.

## Activity presence

A minimal signal that the user recently interacted with the computer. V1 observes system idle duration rather than receiving individual keyboard or pointer events, and does not include activity content.

## Activity content

Sensitive details about what the user did, such as exact keys pressed, typed text, URLs, file names, window titles, screenshots, or mouse coordinate trails.

## Rest policy

The user's configured health timing strategy. In V1, this includes work duration, break duration, reminder mode, idle threshold, and grace period.

## Rest-policy snapshot

The minimum policy values captured when a work cycle or guided break starts so later settings changes cannot reinterpret running or historical behavior.

## Timer preset

A UI shortcut for creating a rest policy, such as 25 minutes of work followed by a 5-minute break.

## Work cycle

The active period from cycle start until a completed, interrupted, or intentionally skipped guided break, an inferred natural break, or an explicit reset. It may include short idle pauses without being reset.

## Natural break

A break inferred from a sufficiently long idle, lock, sleep, or away period. It can satisfy the intent of resting even if the user did not explicitly start a break window.

## Idle threshold buffer

The configured no-input period before Smart Mode enters idle. It delays activity reclassification and is not counted as natural-rest duration.

## Natural-break inference threshold

The V1 Smart Mode rule requiring `idleThresholdSeconds` followed by a full `breakDurationSeconds` of idle time before a natural break is inferred.

## Guided break

A break that starts through Restora's break experience, such as a break window or explicit "start break" action.

## User-initiated guided break

A full guided break started explicitly through an action such as Immediate Break in the tray. It uses the current break duration and the same completion, interruption, and skip rules as a prompted guided break.

## Prompted guided break

A guided break that follows Restora reaching Break Required. Its completed, interrupted, or skipped outcome contributes to reminder-adherence metrics.

## Break adherence

How often the user follows Restora's prompted breaks. This is calculated only from completed, interrupted, and skipped prompted guided-break outcomes; user-initiated and natural breaks remain separate.

## Break completed

A guided break outcome where the configured countdown reaches its deadline. Computer activity does not invalidate completion.

## Break interrupted

A guided break outcome where the active break ends before its deadline because Restora is explicitly terminated. It preserves attempt duration, contributes no guided-rest duration or completed-break count, and immediately advances Restora to the next work cycle. Historical activity-classified interruptions remain readable.

## Break activity evidence

Privacy-preserving activity-presence observations collected during a guided break. V1 may retain them for future local analysis, but they do not determine whether the countdown is completed.

## Break skipped

A guided break outcome where the user deliberately exits or dismisses the break before completion. It contributes no guided-rest duration and immediately advances Restora to the next work cycle.

## Today Summary

The lightweight V1 statistics surface showing today's active work time, completed guided-rest time, natural-rest time, completed, interrupted, and skipped break counts, current state, and next break timing.

## Development foundation

The minimum desktop app infrastructure needed to build and test the V1 product loop locally.

## Release hardening

Distribution work required before broader public release, such as distribution signing, notarization, automatic updates, and polished installers.

## Local diagnostics

Bounded, sanitized logs and optional crash dumps stored only on the user's device and shared only through an explicit export action.

## Remote telemetry

Automatically transmitted product usage, diagnostic, or crash information. Restora does not use remote telemetry in V1.

## Platform adapter

A boundary around OS-specific behavior such as activity detection, notifications, tray integration, lock detection, sleep detection, and startup registration.

## Core domain layer

Platform-independent business logic such as timer state, rest policy, behavior events, and summary derivation.

## Progressive permission request

A permission flow where Restora explains the need for a sensitive capability before triggering the operating system permission prompt.

## Degraded timer mode

An older name for permission fallback behavior. V1 instead offers Timer Mode as a deliberate wall-clock choice because Smart Mode does not require Accessibility permission.

## Pointer activity

Mouse or touchpad interaction. V1 does not receive individual pointer events, coordinates, or movement trails; the operating system may include pointer input when calculating system idle time.

## Screen content monitoring

Detecting or analyzing changes in visible screen content. This is outside V1 because it carries higher privacy sensitivity.

## Smart Mode

An activity-aware timing mode that uses system idle duration and lifecycle state to estimate interactive computer use. V1 does not require Accessibility permission.

## Timer Mode

A predictable timing mode that counts awake and unlocked time regardless of ordinary input inactivity. It pauses for lock, suspend, manual pause, guided break, and application downtime.

## Paused

An explicit user-controlled state in which work-time accumulation, activity detection, and all reminder channels stop together until the user manually resumes Restora. Its interval is intentionally excluded from work, rest, idle, unknown-time, and adherence statistics rather than treated as missing data.

## Activity monitor

A replaceable platform adapter that reports normalized computer activity and lifecycle observations to the application. V1 implements it with Electron `powerMonitor`.

## Interactive active

An activity state where recent system input indicates that the user is interacting with the computer.

## Passive inferred

A future activity state where an optional non-input signal suggests computer use, such as screen changes, without claiming to understand the visible content.

## Activity provenance

Metadata describing the signal source, confidence, observation time, and effective time behind an activity-state transition.

## Unknown activity

An interval that the available adapter cannot classify safely. Unknown time is kept separate rather than silently counted as active or idle.

## Restart gap

An interval between the last reliable observation of one application process and the start of the next. V1 classifies it as unknown rather than work or rest.

## Cycle reset without rest

A reminder-state reset used after a long unknown restart gap. It prevents stale reminders but does not add natural-break duration to health statistics.

## Screen change detection

A future optional Smart Mode signal that detects whether visible screen output changed. It is used to infer passive activity, not to understand or store screen content.

## User-provided API key

An API credential supplied by the user to enable optional cloud AI features. Restora does not require this for V1 or V2.

## Cloud AI feature

An optional feature that sends minimized local summaries to an external AI provider selected by the user.

## Secure storage

Operating-system credential storage used for secrets such as user-provided API keys. Examples include macOS Keychain and Windows Credential Manager.

## Key reference

A non-secret identifier stored in app settings that points to a secret stored in secure storage.

## Derived summary

A minimized aggregate generated from local behavior events, such as total active work time, total rest time, longest continuous work period, and skipped break count.

## Raw event stream

The detailed local sequence of timestamped behavior events. Restora does not send this to cloud AI by default.

## AI suggestion

A proposed insight or rest-policy change generated by AI. By default, suggestions require explicit user confirmation before changing settings.

## Confirmed policy change

A rest-policy update that the user explicitly approved, whether it originated from manual settings or an AI suggestion.

## Sustained background use

A V1 success signal where the user keeps Restora running across multiple workdays instead of disabling or uninstalling it.

## Skip rate

The share of prompted breaks that the user deliberately skips.

## Lightweight monorepo

A single repository containing Restora applications and shared packages, managed with `pnpm workspace` without an additional task runner in V1.

## Domain package

The platform-independent package containing rest policy, timer state, behavior events, and summary rules. It does not depend on Electron, React, SQLite, or operating-system APIs.

## Shared types package

A small package for stable contracts genuinely shared across process or package boundaries, such as typed IPC messages. It is not a catch-all utilities package.

## Desktop build toolchain

The tools that compile, bundle, package, and release the Electron application. Restora uses `electron-vite` for development and bundling, and `electron-builder` for distributable artifacts.

## Application identity

The stable operating-system identity of the installed application. For Restora this includes product name `Restora` and macOS Bundle ID `com.weiliangxu.restora`; changing it may create a separate notification, login-item, signing, data-directory, or update identity.

## Single application instance

The invariant that only one Restora main process may own the timer, activity monitor, tray, and SQLite connection for a user profile. Later launch attempts signal the existing process and then exit.

## Login-item launch

A macOS login startup initiated by the operating system after the user has enabled it. Restora starts background services and the tray quietly without revealing ControlWindow.

## Reminder channel

A presentation mechanism used to tell the user that rest is required, such as a system notification, tray state, or BreakWindow. Channel delivery does not determine the authoritative timer state.

## Project scaffold

The baseline source and build configuration generated by the electron-vite CLI. It provides the initial process entry points and is reviewed and adapted to Restora's security and architecture boundaries.

## Privileged capability

An operation that can access local data, Node.js, Electron APIs, the filesystem, credentials, or operating-system services. Restora keeps privileged capabilities in the main process or narrowly scoped preload code.

## Preload API

The small typed business interface exposed to a sandboxed renderer through Electron's context bridge. It does not expose raw IPC or general Node.js capabilities.

## Application snapshot

A serializable view of authoritative main-process state sent to a renderer for display, including timer, activity, policy, reminder, and summary fields relevant to that window.

## ControlWindow

The singleton everyday workspace containing Today, Rest Records, and Settings. Closing it hides it to the tray without stopping background services.

## BreakWindow

An independent on-demand renderer window for guided rest. During a break, Main creates one BreakWindow per connected display; all instances share one authoritative break session and a narrowly scoped preload API.

## BreakWindow group

The main-owned set of per-display BreakWindow instances that jointly cover all connected displays during one guided break. It is presentation topology, not multiple break sessions.

## Activity distribution

A 24-hour visual projection of provenance-aware interactive, idle, guided-rest, natural-rest, and unknown segments.

## Activity bucket

A 15-minute local-day query unit containing the proportion of time classified as interactive, idle, guided rest, natural rest, or unknown.

## Renderer mirror store

The ephemeral Zustand store that holds the latest application snapshot and temporary presentation state. It is not a persistence or business-logic layer.

## Semantic theme token

A CSS variable named by interface purpose, such as background, foreground, muted, destructive, or focus ring, rather than by a fixed color value.

## UI primitive

An accessible low-level interaction component, such as a dialog, switch, menu, or tooltip. Restora initially uses Radix primitives through shadcn/ui-generated source.

## Composition root

The main-process location where application services, repositories, clocks, and platform adapters are constructed and connected.

## Database migration

A versioned SQL change that upgrades an existing local database schema before the application begins normal operation.

## Migration backup

A bounded, consistent copy of the local database created immediately before an existing profile is upgraded. Restora retains the two newest migration backups and never substitutes one for the live database automatically.

## Repository contract

An application-facing interface such as `EventStore` or `SettingsRepository` that hides SQLite and Drizzle details from domain logic.

## Runtime boundary

A point where data enters trusted application logic from IPC, persistence, import, synchronization, or an external provider and therefore requires runtime validation.

## Boundary schema

A Zod schema that validates and types a runtime contract at a process, persistence, or external-data boundary.

## WAL

SQLite write-ahead logging mode, used to improve durability and reduce contention between bounded reads and writes.

## Release hardening

The work required after the core product loop is stable to prepare a public release, including distribution signing, notarization, installers, automatic updates, and release validation.
