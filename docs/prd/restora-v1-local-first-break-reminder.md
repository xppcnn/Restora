# Restora V1 PRD: Local-first Break Reminder

Labels: `ready-for-agent`

## Problem Statement

People who work on computers for long stretches often lose track of time, skip breaks, and only notice fatigue after it has already built up. Existing timer tools can remind them to rest, but many behave like simple wall-clock timers: they keep counting while the user is away, interrupt at awkward moments, or ask for sensitive permissions without first earning trust.

Restora V1 needs to give users a genuinely useful desktop break reminder that can run quietly in the background, understand active work time well enough to avoid obvious false reminders, and preserve a privacy boundary strong enough for users to leave it running every day.

## Solution

Restora V1 is a local-first desktop break reminder for macOS-first development. It uses a `RestPolicy` to decide when to prompt for rest, records a local event stream in SQLite, and derives Today Summary aggregates from behavior events.

The product offers two timing modes:

- Smart Mode uses system idle time and lifecycle signals to estimate interactive computer use without collecting individual input events.
- Timer Mode uses simpler wall-clock timing and manual pause behavior.

In Smart Mode, break prompts are based on active work time, not wall-clock time. Short idle periods pause the work cycle without resetting it, while long idle, lock, sleep, or away periods may count as natural breaks. In normal mode, Restora gives a fixed 90-second grace period before interrupting. In strict mode, Restora can show a stronger full-screen break window, but it must always preserve an escape path.

V1 includes settings, tray controls, system notifications, a break window, local persistence, and a lightweight Today Summary. It does not include AI analysis, cloud sync, app usage ranking, screen change detection, or full analytics.

The normal control workspace uses a sidebar with Today, Rest Records, and Settings. Today presents current-cycle progress, estimated interactive time, guided and natural rest, and a 24-hour provenance-aware activity distribution. The break experience is a separate renderer window.

## User Stories

1. As a desk worker, I want Restora to remind me to rest after a configurable amount of active work time, so that I do not overwork without noticing.
2. As a desk worker, I want the app to run in the background, so that I do not have to keep a window open for reminders to work.
3. As a desk worker, I want to choose a 25-minute work preset, so that I can use a familiar short focus rhythm.
4. As a desk worker, I want to choose a 45-minute work preset, so that I can use a longer default work rhythm.
5. As a desk worker, I want to choose a 60-minute work preset, so that I can match my existing work habits.
6. As a desk worker, I want to set a custom work duration, so that Restora matches my personal routine.
7. As a desk worker, I want to set a custom break duration, so that breaks are short enough to actually take.
8. As a desk worker, I want to choose normal mode, so that Restora nudges me without immediately interrupting.
9. As a desk worker, I want to choose strict mode, so that Restora gives me stronger help when I know I tend to skip breaks.
10. As a desk worker, I want strict mode to preserve an escape path, so that I can handle urgent work without feeling trapped.
11. As a desk worker, I want Restora to count only active work time in Smart Mode, so that time away from the computer does not incorrectly trigger a break.
12. As a desk worker, I want short idle periods to pause rather than reset the work cycle, so that getting water or thinking briefly does not erase progress toward a reminder.
13. As a desk worker, I want long idle periods to count as natural breaks, so that Restora does not ask me to rest immediately after I already left the computer.
14. As a desk worker, I want lock screen and sleep periods to be excluded from active work time, so that the app does not backfill time when I was not working.
15. As a desk worker, I want a system notification when a break becomes required, so that I get an early low-interruption signal.
16. As a desk worker, I want a short grace period when I am actively typing, so that I can finish my immediate thought before the break window appears.
17. As a desk worker, I want a full-screen break window when it is time to rest, so that I have a clear break experience.
18. As a desk worker, I want the break window to show a countdown, so that I know when the break will finish.
19. As a desk worker, I want the break window to suggest simple rest guidance, so that I know what to do during the break.
20. As a desk worker, I want a break to complete when its countdown reaches zero, so that the recorded result matches the visible experience.
21. As a desk worker, I want incidental computer activity not to invalidate a finished countdown, so that coarse activity estimates do not unfairly reject my rest.
22. As a desk worker, I want to skip a break intentionally, so that I can handle exceptional moments.
23. As a desk worker, I want skipped breaks to be recorded, so that I can see whether I am ignoring rest too often.
24. As a desk worker, I want natural breaks to be counted separately from guided breaks, so that my health summary feels fair.
25. As a desk worker, I want guided breaks to be counted separately from natural breaks, so that I can tell whether the app's reminders are helping.
26. As a desk worker, I want a tray menu with immediate rest, pause Restora, settings, statistics, and quit, so that I can control Restora without opening a full window.
27. As a desk worker, I want the tray status to show current work progress and time until next break, so that I can glance at my state.
28. As a desk worker, I want a Today Summary, so that I can see whether I rested enough today.
29. As a desk worker, I want Today Summary to show active work time, so that I understand my actual computer use.
30. As a desk worker, I want Today Summary to show total rest time, so that I can see whether I balanced work with breaks.
31. As a desk worker, I want Today Summary to show completed guided break count, so that I know how often I followed prompts.
32. As a desk worker, I want Today Summary to show skipped break count, so that I can notice when I am resisting breaks.
33. As a desk worker, I want Restora to explain that Smart Mode estimates interactive use from system idle time, so that I understand the limit of the measurement.
34. As a privacy-conscious user, I want Restora to record activity presence but not activity content, so that the app does not become monitoring software.
35. As a privacy-conscious user, I want Restora not to record exact keys, typed content, mouse coordinate trails, URLs, window titles, file names, or screenshots, so that my sensitive work remains private.
36. As a privacy-conscious user, I want Restora to work locally without an account, so that my rest and usage data stays on my computer.
37. As a privacy-conscious user, I want both V1 timing modes to work without Accessibility permission, so that the core reminder does not require sensitive access.
38. As a future enhanced-mode user, I want optional permissions to be requested progressively, so that I can decide after I understand the value and privacy boundary.
39. As a future enhanced-mode user, I want settings to show optional capability status and re-authorization actions, so that permission failures do not disable the core reminder.
40. As a first trial user, I want Restora to work reliably on macOS, so that the first version is stable in the developer's primary environment.
41. As a future Windows user, I want the core product model not to depend on macOS concepts, so that Windows support can be added later.
42. As a developer, I want timer behavior to be modeled as platform-independent core domain logic, so that activity adapters can differ by OS without changing the rest logic.
43. As a developer, I want behavior events to be the source of truth, so that current summaries and future analytics can be derived consistently.
44. As a developer, I want aggregates to be derived rather than stored as the only source of truth, so that future changes can recalculate statistics from events.
45. As a product owner, I want V1 success measured by sustained background use, so that we optimize for a tool users actually keep running.
46. As a product owner, I want to track break adherence and skip rate, so that we can tell whether reminders are helping or annoying users.

## Implementation Decisions

- V1 is local-first. It does not require accounts, cloud sync, or cloud AI.
- The source of truth is a local behavior event stream persisted in SQLite.
- Persisted behavior events use a SQLite-assigned sequence for canonical local order, a UUID for identity, wall-clock epoch time for calendar placement, and an event-specific schema version.
- Wall-clock timestamps never determine authoritative event replay order.
- Aggregates such as Today Summary are derived from events rather than being the only stored record.
- Persistence uses a hybrid model: immutable behavior events, ordinary current-value settings tables, and rebuildable projections with optional checkpoints.
- V1 does not adopt a general event-sourcing framework or event-source every UI and configuration value.
- Unobserved time across application shutdown or failure remains `unknown` unless an authoritative lifecycle signal proves otherwise.
- Short restart gaps restore persisted work-cycle progress; gaps at or above the natural-break threshold reset the cycle without being counted as natural rest.
- Incomplete activity segments stop at the last reliable observation and are never extended across application downtime.
- Runtime duration uses a monotonic clock, while persisted event placement and daily distributions use wall-clock epoch time.
- Timer intervals trigger recalculation from elapsed time rather than incrementing counters; accumulated progress is persisted on meaningful state transitions.
- V1 derives daily and hourly buckets in the device's local time zone and does not preserve event-local time zones across travel or later time-zone changes.
- Activity segments crossing local midnight are split across the applicable local calendar days.
- V1 uses `RestPolicy`, not pomodoro-specific vocabulary, as the core timing configuration.
- A V1 `RestPolicy` includes work duration, break duration, reminder mode, idle threshold, and grace period.
- Work cycles snapshot the applicable rest policy when they start; later settings changes apply to the next cycle and do not reinterpret history.
- Guided breaks retain the break duration captured when they start. Applying new settings immediately requires an explicit current-cycle restart event.
- UI timer presets may include 25 minutes, 45 minutes, 60 minutes, and custom durations.
- The timer state machine uses `IDLE`, `WORKING`, `BREAK_REQUIRED`, and `BREAKING`.
- `IDLE` pauses active-work accumulation without resetting the current work cycle.
- Smart Mode enters `IDLE` after `idleThresholdSeconds`; only an additional full `breakDurationSeconds` of idle time infers a natural break and resets the cycle.
- The idle-threshold buffer is not counted as rest, preventing overlap between active-work and natural-break duration.
- The configured break duration is the minimum qualification threshold for natural rest, not its fixed recorded duration. After qualification resets the work cycle, Restora finalizes the record with the full idle-state duration when qualifying activity resumes.
- If Restora stops before observing that resume boundary, the natural-break record retains its minimum confirmed duration and is not extended across unknown downtime.
- Break reminders are based on active work time in Smart Mode, not wall-clock time.
- Normal mode uses a fixed 90-second grace period before showing the interruptive break window. Reaching the work threshold immediately updates the tray and attempts a notification; if the user does not start the break, the synchronized BreakWindow group opens when the grace period expires.
- Strict mode enters the guided-break window without a grace period. V1 does not expose grace-period configuration in Settings.
- First-run setup explains why notifications are used and requests macOS notification authorization only after setup is completed.
- Notification authorization and delivery are optional reminder-channel outcomes, not timer-state transitions. Denial or delivery failure does not block `BREAK_REQUIRED` or `BREAKING`.
- When notification delivery is unavailable, normal mode still updates the tray and shows BreakWindow after the grace period; strict mode continues directly to BreakWindow.
- Settings reports the operating system's actual notification authorization state and can open the relevant system settings. Restora does not repeatedly request authorization after denial.
- Strict mode may show a full-screen, always-on-top break window, but it is a strong reminder rather than system lockdown.
- Strict mode must preserve an escape path such as confirmed skip or deliberate long-press exit.
- V1 guided break completion is determined by the configured countdown reaching its fixed deadline.
- Interactive computer use during a guided break does not reset, extend, or invalidate the countdown.
- Activity-presence observations remain available for future local analysis but do not determine the V1 break outcome.
- An interrupted break is reserved for an active break terminated before its deadline by explicit application shutdown. It preserves attempt duration but contributes neither guided-rest duration nor completed-break count.
- An observed lock or suspend during a guided break counts as low-activity rest. If the fixed deadline passes while locked or suspended, Restora completes the break and begins the next cycle without showing BreakWindow again after unlock or resume.
- Early deliberate exit records a skipped break.
- BreakWindow does not expose application pause. Its early-exit action records a skipped break with no rest credit, closes the synchronized window group, and starts the next work cycle immediately.
- The tray's Immediate Break action starts a full user-initiated guided break immediately, using the current RestPolicy's break duration and the same multi-display, countdown, and outcome rules as a prompted guided break.
- A completed user-initiated guided break contributes its configured duration to guided-rest time and increments completed guided-break count, while retaining its `user_initiated` source in detailed history.
- Interrupted or skipped user-initiated guided breaks are retained in rest history with their `user_initiated` source.
- Today Summary's interrupted and skipped counts include prompted guided breaks only. User-initiated interruptions and skips remain available in rest history but do not affect reminder-effectiveness aggregates.
- Guided breaks and natural breaks are counted separately.
- V1 records activity presence, not activity content.
- V1 observes system idle duration and lifecycle state without receiving individual keyboard or pointer events.
- V1 must not record exact key values, typed content, pointer coordinate trails, screenshots, window titles, browser URLs, or file names.
- V1 Smart Mode does not monitor screen content or screen changes.
- Future screen change detection is allowed only as a separately explained, optional Smart Mode enhancement for passive activity inference.
- V1 exposes Smart Mode and Timer Mode. Smart Mode estimates interactive use; Timer Mode uses wall-clock timing and manual pause behavior.
- Paused is an explicit user-controlled state that stops work-time accumulation, activity detection, and every reminder channel together. It is not a notification-only mute.
- Pause boundaries are persisted, but the enclosed interval is excluded from work, rest, idle, unknown-time, and adherence calculations. The current work-cycle progress is preserved and continues after resume.
- V1 pause has no duration presets or automatic deadline. It remains active across application restarts and login launches until the user explicitly resumes Restora.
- Today projections expose paused coverage separately so the chart can label the interval as paused without treating it as missing data or including it in activity percentages.
- Timer Mode accumulates only while the system is awake and unlocked; ordinary input inactivity does not pause it or infer natural rest.
- In Timer Mode, only an observed lock or suspend interval of at least the configured break duration may infer natural rest.
- V1 Smart Mode uses Electron `powerMonitor` behind a replaceable `ActivityMonitor` adapter and does not require Accessibility permission.
- Future optional activity capabilities request permissions progressively after explanation and user intent.
- First-run setup explicitly offers login startup, enabled by default but applied only after the user completes setup.
- A login-item launch starts Restora quietly in the tray; an explicit user launch reveals ControlWindow.
- Settings reconciles the saved startup preference with the operating system's actual login-item state and surfaces registration failures without blocking normal use.
- Activity is modeled as provenance-aware state transitions and derived segments, distinguishing interactive, passive-inferred, idle, locked, suspended, and unknown time.
- Activity events preserve signal source, confidence, observation time, effective time, and schema version; periodic samples are not persisted individually.
- The product is macOS-first for V1 development and first small-scope trial. The first supported target is macOS 13 Ventura or later on Apple Silicon (`arm64`).
- The Electron runtime is pinned to an explicitly tested stable version; dependency updates do not float the runtime without native-module and packaged-app verification.
- Intel (`x64`) and Universal macOS artifacts are deferred until public release hardening.
- Core domain logic remains platform-independent behind platform adapters.
- The repository uses a lightweight `pnpm workspace` monorepo with `apps/desktop`, `packages/domain`, and `packages/shared-types` as the initial units.
- Desktop-only code, including Electron, SQLite adapters, permissions, activity detection, tray behavior, and macOS integration, remains in `apps/desktop`.
- V1 does not create placeholder web, server, sync, or AI packages and does not require Nx or Turborepo.
- The desktop toolchain uses Electron, React, TypeScript, and `electron-vite` for development and process bundling.
- The desktop application is created from the electron-vite React TypeScript CLI template, then adapted to Restora's architecture; process entry points and build configuration are not assembled manually.
- The stable application identity is product name `Restora`, macOS Bundle ID `com.weiliangxu.restora`, and workspace package name `@restora/desktop`.
- The root `package.json` is the single source of the application version; desktop package metadata and build configuration consume that version instead of maintaining independent values.
- V1 does not register a custom URL scheme or file association.
- Renderer styling uses Tailwind CSS 4, shadcn/ui CLI components with Radix primitives, Lucide icons, and semantic CSS-variable themes.
- UI components remain in the desktop renderer until a second application creates demonstrated reuse; V1 does not create a speculative shared UI package.
- Break-window animation uses CSS and respects reduced-motion preferences; V1 does not require a separate animation framework.
- The singleton ControlWindow and on-demand BreakWindow role use separate renderer and preload entry points managed only by the main process.
- On macOS, ControlWindow supports native full-screen so top-edge hover reveals the system menu and traffic-light controls. Main temporarily hides a visible ControlWindow during `BREAKING` and restores its prior full-screen state afterward, preventing conflicts with BreakWindow presentation.
- Entering `BREAKING` creates one synchronized BreakWindow per connected display so the guided break covers every display. All windows represent one main-owned break session rather than independent timers.
- Break windows are frameless windows sized to each display's bounds; they do not use macOS native full-screen Spaces or kiosk mode. Display additions and removals are reconciled while the break is active.
- Break actions carry the active break-session ID and are idempotent. An action accepted from any display updates the one break session and closes or refreshes the entire BreakWindow group.
- Closing ControlWindow hides it to the tray; in macOS native full-screen it first waits for the full-screen Space to exit, preventing a black empty Space. Closing does not stop the timer, activity monitor, tray, or reminder services.
- Restora acquires Electron's single-instance lock before opening SQLite or starting background services; a process that cannot acquire the lock exits without initializing application state.
- Launching Restora again asks the existing instance to reveal the appropriate window: normally ControlWindow, or the active BreakWindow while a strict guided break is in control.
- The V1 Today workspace follows a sidebar-and-data-workspace layout and does not display an unsupported fatigue percentage or health score.
- Main derives 15-minute activity buckets for the Today chart; Renderer uses Recharts and never receives raw behavior events for visualization.
- Unknown chart intervals remain gaps, and activity, guided rest, and natural rest use distinct semantic visual encodings.
- Intentionally paused intervals are visually distinguishable from unknown gaps and are excluded from chart ratio denominators.
- Application packaging uses `electron-builder`; `electron-updater` is introduced only during public release hardening.
- The first trial artifact is produced locally through a single root command, `pnpm release:mac`, which builds and signs an Apple Silicon `.dmg` without publishing it.
- Generated packages and signing material are never committed to Git. V1 does not configure an update feed or automated release workflow.
- Renderer processes are sandboxed presentation clients with context isolation enabled and Node.js integration disabled.
- The main application service is the single authority for timer, activity, policy, reminder, and summary state.
- Renderer startup loads a typed application snapshot and mirrors subsequent main-process snapshots in an ephemeral Zustand store.
- Zustand contains only snapshot and presentation state; it does not persist data, run business state machines, or rebuild projections.
- SQLite, system APIs, activity data, permissions, and application orchestration are owned by the main process behind application services and adapters.
- Preload exposes a small typed business API over validated asynchronous IPC; raw `ipcRenderer` and generic privileged APIs are never exposed to the renderer.
- Zod 4 validates IPC input, persisted JSON event payloads, and settings at runtime boundaries; trusted domain values are not repeatedly parsed.
- Validation errors map to safe application error codes and do not expose stack traces, SQL details, or secrets to the renderer.
- Local persistence uses `better-sqlite3` with Drizzle schema definitions and versioned SQL migrations, owned by the main process.
- The database uses WAL and foreign-key enforcement, lives below Electron's user-data directory, and is accessed through application-facing repository contracts.
- When an existing database requires migration, startup checkpoints WAL and creates a consistent pre-migration backup before running transactional migrations; at most the two newest migration backups are retained.
- A migration failure is fail-closed: timer, activity, tray, and reminder services do not start. A main-owned native recovery dialog offers retry, opening the data directory, or a separately confirmed application reset; Restora never resets data automatically.
- Minimized behavior history is retained locally until the user deletes it; V1 has no automatic expiration policy.
- Clear History removes events and derived data while preserving settings; Reset Application removes history and settings and returns to first-run state.
- Destructive data clearing confirms intent, truncates applicable WAL history, compacts storage, rebuilds empty projections, and reports success only after completion.
- V1 diagnostics remain local: capped sanitized logs and optional local crash dumps are never uploaded automatically.
- V1 does not integrate remote product analytics, telemetry, Sentry, or PostHog.
- Export Diagnostics is user-initiated, previews included files, and excludes the behavior database by default.
- Native database compatibility is verified against the pinned Electron version in both development and packaged-app tests.
- Platform adapters cover activity detection, notifications, tray behavior, lock detection, sleep detection, startup registration, and future secure storage.
- V1 includes development foundation work: Electron and React structure, main/renderer IPC, local SQLite, tray, notifications, background running, and macOS local development support.
- Small-scope trial readiness includes an `arm64` macOS package, the application signing needed to validate system notifications on the pinned Electron runtime, basic permission explanations, and minimal crash/log support.
- Public release hardening, including distribution signing and notarization, Intel or Universal macOS artifacts, automatic updates, Windows packaging, and polished `.dmg` or `.exe` flows, is outside the V1 core loop.
- Phase 3 cloud AI, if added later, uses user-provided API keys and derived summaries by default.
- User-provided API keys must be stored in system secure storage, not plaintext SQLite.
- AI suggestions may propose policy changes later, but must require user confirmation by default.

The core state machine decision can be summarized as:

```text
IDLE
  -> WORKING
  -> BREAK_REQUIRED
  -> BREAKING
  -> WORKING
```

`IDLE` can also resume back to `WORKING` without clearing the current work cycle. A sufficiently long idle period can produce a natural break and reset the work cycle according to the rest policy.

Suggested implementation slices:

1. Scaffold the lightweight `pnpm workspace`, Electron and React desktop application, and platform-independent domain package with background running.
2. Implement the core domain layer for `RestPolicy`, timer state, injectable wall and monotonic clock behavior, and behavior event definitions.
3. Implement the SQLite event store, current-value settings repository, projection checkpoints, and aggregate derivation for Today Summary.
4. Implement the `ActivityMonitor` contract and Electron `powerMonitor` adapter for system idle, lock, and suspend state.
5. Implement provenance-aware activity transitions, segment projection, and Timer Mode.
6. Explain Smart Mode's estimate boundary in settings and reserve progressive permission UI for future optional capabilities.
7. Implement tray status and tray actions.
8. Implement normal-mode break required flow with notification, grace period, and break window.
9. Implement strict-mode strong reminder with explicit escape path.
10. Implement guided break completion, interruption, skipping, and natural break handling.
11. Implement Today Summary UI.
12. Add minimal logging and a local `pnpm release:mac` path that produces a signed macOS 13+ `arm64` trial DMG.

## Testing Decisions

The primary testing seam should be the V1 product loop boundary: a test harness drives the core app service with a controllable clock, fake platform adapters, and a real or test event store, then asserts externally observable behavior.

Good tests should verify behavior rather than implementation details. They should not assert private reducer internals when the same confidence can be gained by observing state transitions, emitted events, derived summaries, and requested UI/platform effects.

V1 uses Vitest for domain, application-service, repository, migration, and projection tests. Renderer components use React Testing Library and `user-event` in a DOM test environment.

V1 does not use Playwright or another automated full-UI Electron E2E framework. A packaged-app smoke mode launches against a temporary user-data directory, runs migrations, opens the native SQLite module, verifies that control and break renderer/preload entry points can load, then exits with a diagnostic status. Real tray, notification, idle, lock, sleep, full-screen, and always-on-top behavior follows a macOS manual acceptance checklist.

The highest-value test scenarios are:

- Smart Mode accumulates estimated interactive work time from system idle observations.
- Activity polling emits persisted events only when normalized state changes.
- Activity segment projections preserve source and confidence and distinguish unknown time.
- Settings load without event replay, while behavior projections can be rebuilt from events after deleting their checkpoints.
- Changing settings during a work cycle does not alter that cycle or an active break; the next cycle uses the new policy snapshot.
- Event and checkpoint schema versions reject or migrate incompatible data explicitly.
- Malformed IPC input, settings, and event payloads fail boundary validation without partially applying state changes.
- Clear History leaves settings intact and removes behavior history, checkpoints, projections, and recoverable WAL content.
- Reset Application returns a populated profile to the same observable state as a fresh profile.
- Diagnostic logs stay within size limits and omit behavior payloads, activity timelines, credentials, content, and unnecessary absolute paths.
- Diagnostic export includes only previewed metadata, sanitized logs, and explicitly selected crash dumps.
- Projection replay follows event sequence even when wall-clock timestamps move backward.
- Duplicate event UUIDs are rejected and checkpoint replay resumes after the last applied sequence.
- Wall-clock changes do not alter the running countdown, and monotonic runtime values are never compared across process restarts.
- Timer results are unchanged when interval callbacks are delayed or coalesced.
- Local-midnight projection tests split one activity segment across two daily summaries.
- Idle pauses active work time without clearing the work cycle.
- Returning from short idle resumes the previous active-work total.
- Long idle produces a natural break and updates derived rest statistics.
- A natural break that continues beyond the minimum threshold is finalized with its actual idle-state duration when activity resumes, while remaining one history record.
- Idle shorter than `idleThresholdSeconds + breakDurationSeconds` pauses work when applicable but does not reset the cycle or create natural-rest duration.
- Lock and sleep periods do not backfill active work time.
- Short application restarts preserve accumulated progress without counting downtime, while long unknown gaps reset the cycle without increasing rest statistics.
- Reaching the work threshold enters `BREAK_REQUIRED`.
- Normal mode first emits a lower-interruption prompt and applies the grace period.
- Grace period expiration requests the break window.
- Strict mode can request the break window immediately.
- Strict mode always exposes and records an escape path.
- Guided break completion records `break_completed` when the configured countdown reaches zero, regardless of observed computer activity.
- Break activity does not reset, extend, or invalidate the countdown.
- Explicit application shutdown before the deadline records `break_interrupted`, while historical interrupted records remain readable.
- Guided-break lifecycle reconciliation covers lock and suspend through the fixed deadline, including completion processed after unlock or resume without duplicate window presentation.
- Early deliberate exit records `break_skipped`.
- A skipped break atomically starts a new work cycle using the latest current RestPolicy; it does not preserve the threshold-reached cycle or add guided-rest duration.
- Today Summary derives active work time, completed guided-break time, natural-break time, completed guided-break count across all origins, and prompted-only interrupted and skipped counts from events.
- Both V1 timing modes work without Accessibility permission.
- Timer Mode continues through ordinary no-input periods but pauses on lock, suspend, manual pause, guided break, and application downtime.
- Pause start and resume preserve work-cycle progress, exclude the paused interval from summaries, and do not infer or reset a natural break regardless of pause duration.
- Relaunching while paused restores the paused state without starting activity detection or reminder scheduling; the tray and ControlWindow remain available so the user can resume explicitly.
- Timer Mode never creates a natural break from an unlocked no-input interval.
- Future optional permission flows do not trigger an OS prompt until the user enables the corresponding capability.
- Activity events never include activity content fields such as key values, typed text, pointer coordinates, URLs, window titles, file names, or screenshots.

Modules to test once the codebase exists:

- Core domain timer and rest-policy service.
- Event store contract and SQLite implementation.
- Settings repository, projection rebuild, and checkpoint compatibility.
- Shared Zod contracts for IPC, settings, and versioned event payload replay.
- Main/preload/renderer snapshot contracts, subscription cleanup, and selector-scoped renderer updates.
- ControlWindow hide/show behavior, background continuity, independent BreakWindow creation, and each window's restricted preload surface.
- Multi-display BreakWindow grouping, mixed display scale factors, display attach/detach, idempotent cross-window actions, and relocation to the remaining displays.
- Activity-distribution visual states remain distinguishable in light, dark, and reduced-motion modes.
- Fifteen-minute bucket projection, midnight boundaries, unknown gaps, responsive chart sizing, tooltip content, and chart accessibility behavior.

Manual and packaged verification:

- Signed macOS 13+ `arm64` trial application starts with the production bundle and native `better-sqlite3` module.
- A fresh temporary profile and an upgraded fixture database both complete startup migrations.
- A failed migration leaves the source database and its pre-migration backup recoverable, starts no background services, and exposes only the approved recovery actions.
- Control and break renderer/preload entry points complete their restricted readiness handshake.
- macOS manual acceptance covers tray, notifications, startup-at-login, idle transitions, lock, sleep, full screen, always-on-top behavior, and escape paths.
- Notification acceptance covers first-run explanation, grant, denial, external permission changes, delivery failure, tray fallback, and eventual BreakWindow presentation.
- Startup acceptance distinguishes first-run consent, quiet login-item launch, explicit launch, external login-item removal, and registration failure.
- Light, dark, and system themes; keyboard focus behavior; reduced-motion behavior; and accessible shadcn/Radix control states.
- Today Summary derivation.
- Activity mode selection, `ActivityMonitor` behavior, and provenance-aware segment projection.
- Platform adapter integration through fakes for macOS activity, lifecycle, notification, tray, and window requests.

There is no existing test prior art in the repository because the codebase has not yet been scaffolded.

## Out of Scope

- Cloud sync.
- Accounts and authentication.
- Windows, Intel macOS, and Universal packaging for the first V1 development loop.
- Public distribution signing, notarization, and release credential automation.
- Automatic updates.
- Full public release installer polish.
- AI analysis.
- AI health reports.
- AI-personalized strategy changes.
- User-provided API key UI.
- Secure storage implementation for API keys.
- Automatic history-retention periods and data export.
- Remote telemetry, product analytics, and automatic crash upload.
- App usage statistics.
- Window title, URL, file name, screenshot, or typed-content collection.
- Screen content monitoring.
- Screen change detection.
- 20-20-20 eye exercise flows.
- Sedentary reminder rules.
- Weekly, monthly, or contribution-style analytics.
- Health score.
- Fatigue percentage.
- Empty navigation destinations for future AI, planning, accuracy, or device features.
- Team dashboard.
- Multi-device sync.
- Travel-aware and cross-time-zone history.

## Further Notes

V1 success should be evaluated by sustained background use and break adherence, not by feature count alone.

Target product signals:

- User keeps Restora installed and running for 7 consecutive days.
- User completes at least 3 guided breaks per day.
- Skip rate stays at or below 50%.
- User does not disable background running.
- User is willing to enable startup at login.

Engineering completion signals:

- Stable background operation.
- Accurate active work time accumulation.
- Reliable break prompts.
- Local event recording.
- Today Summary generation.

The issue tracker publishing step is blocked until a repository or issue tracker target is configured. When available, this PRD should be published as an issue with the `ready-for-agent` label.
