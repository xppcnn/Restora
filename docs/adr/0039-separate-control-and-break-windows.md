# ADR 0039: Separate the control workspace from the break experience

## Status

Accepted

## Context

Restora needs a quiet everyday workspace for settings and summaries, while break reminders must appear even when that workspace is hidden. A full-screen or always-on-top break experience has different lifecycle, focus, display-placement, and privileged-command requirements from the normal control interface.

Using a React modal inside the control window would fail when the control window is closed or hidden and would give the break surface a broader preload API than it needs.

## Decision

The desktop application will use two main BrowserWindow roles with separate renderer and preload entry points:

- `ControlWindow`: a singleton workspace for Today, Rest Records, and Settings. Closing it hides it to the tray while background services continue.
- `BreakWindow`: an on-demand independent break-window role created and controlled by the main process. ADR 0050 defines its per-display instances during an active break.

The BreakWindow preload exposes only its snapshot subscription and explicit break actions such as complete, skip, or the configured escape path. It does not expose settings, general summaries, database operations, or generic IPC.

The ControlWindow uses a restrained utility layout inspired by the supplied reference:

```text
Sidebar
├── Today
├── Rest Records
└── Settings

Today workspace
├── Current cycle
├── Estimated interactive time today
├── Guided break count
├── Natural rest duration
└── 24-hour activity distribution
```

The activity distribution distinguishes interactive activity, idle, guided rest, natural rest, and unknown time through stable visual encodings.

V1 does not display a fatigue percentage or health score because system idle and break events cannot support that precision. Current-cycle progress may be shown as a percentage because it has a defined calculation.

Unavailable future areas such as AI Analysis, Planning, Accuracy, or device sync do not appear as empty navigation destinations in V1.

## Consequences

The control workspace can remain hidden without preventing reminders.

The break surface has a smaller security and command boundary and can use independent full-screen and always-on-top behavior.

electron-vite requires multiple renderer and preload inputs, and verification must cover both window roles.
