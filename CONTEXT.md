# Restora

Restora is a local-first desktop rest reminder that distinguishes observed computer activity, inferred rest, and unknown time so reminders and later analysis do not claim more certainty than the available signals support.

## Timing And Work

**Rest Policy**:
The user's configured rules for work duration, break duration, timing mode, reminder strength, idle threshold, and grace period.
_Avoid_: Pomodoro config, timer config

**Work Cycle**:
The accumulated work period between cycle start and a completed, interrupted, or intentionally skipped guided break, an inferred natural break, or an explicit reset. Short idle pauses do not erase it.
_Avoid_: Session, pomodoro

**Smart Mode**:
A timing mode that estimates interactive computer use from system idle and lifecycle signals.
_Avoid_: Intelligent monitoring, keyboard monitoring

**Timer Mode**:
A timing mode that counts awake and unlocked time regardless of ordinary input inactivity.
_Avoid_: Dull mode, degraded mode

**Break Required**:
The state reached when a work cycle satisfies its policy's work duration but a break has not started.
_Avoid_: Forced break

**Paused**:
A user-controlled state in which Restora stops work-time accumulation, activity detection, and every reminder channel together. Its interval is explicitly excluded from work, rest, idle, unknown-time, and adherence calculations.
_Avoid_: Muted, notification pause

## Activity

**Interactive Activity**:
Time classified from recent system input without receiving individual key or pointer events.
_Avoid_: Productive time, deep work

**Passive Inferred Activity**:
Time a future optional non-input signal classifies as likely computer use without understanding visible content.
_Avoid_: Screen content activity, verified activity

**Idle**:
Observed time after the no-input threshold where active-work accumulation is paused.
_Avoid_: Break, away

**Unknown Time**:
An interval the available signals cannot classify safely, including unobserved application downtime.
_Avoid_: Idle time, rest time

**Activity Provenance**:
The signal source, confidence, observation time, and effective time that explain an activity classification.
_Avoid_: Accuracy score

## Rest

**Guided Break**:
A break entered through Restora's break experience or an explicit start-break action.
_Avoid_: Verified break, forced break

**User-Initiated Guided Break**:
A full guided break the user starts explicitly, such as through the tray's Immediate Break action. It uses the current break duration and the same outcome rules as a prompted guided break.
_Avoid_: Quick break, manual timer

**Prompted Guided Break**:
A guided break started in response to Restora reaching Break Required. Its outcome is used to measure reminder adherence.
_Avoid_: Forced break, automatic break

**Natural Break**:
A break inferred from a sufficiently long observed idle, lock, or suspend interval and kept distinct from a guided break.
_Avoid_: Guided break, confirmed rest

**Break Completed**:
A guided-break outcome where the configured duration elapses with sufficiently low observed computer activity.
_Avoid_: Rest verified

**Break Interrupted**:
A guided-break outcome where meaningful computer activity occurs during the fixed break countdown. It preserves the attempt duration but contributes no guided-rest duration or completed-break count, then immediately begins the next work cycle.
_Avoid_: Break skipped

**Break Skipped**:
A guided-break outcome where the user deliberately exits before completion. It records no rest duration and immediately begins the next work cycle.
_Avoid_: Break interrupted

**Break Adherence**:
The relationship between prompted guided breaks and their completed, interrupted, or skipped outcomes. User-initiated outcomes do not enter this metric.
_Avoid_: Total rest rate

## Local Data

**Clear History**:
The user action that permanently removes behavior history and derived data while preserving current settings.
_Avoid_: Reset, clear cache

**Reset Application**:
The user action that permanently removes history and settings and returns Restora to its first-run state.
_Avoid_: Clear history, log out
