# ADR 0038: Use Tailwind CSS 4 with shadcn, Radix, and Lucide

## Status

Accepted

## Context

Restora needs a polished desktop interface with accessible controls, consistent theming, and enough ownership to tailor the product beyond a generic component-library appearance. The project should avoid building foundational dialogs, menus, switches, and focus behavior from scratch.

Only the desktop application exists in V1, so a shared UI package would be speculative.

## Decision

The renderer UI stack will use:

- Tailwind CSS 4 through the official Vite plugin.
- shadcn/ui components added through the shadcn CLI.
- Radix primitives as the initial accessible interaction base.
- Lucide React for interface icons.
- Semantic CSS variables for color, spacing, radius, typography, and light/dark themes.

After the electron-vite CLI creates `apps/desktop`, shadcn is initialized inside that workspace through its CLI. Components are added only when a real V1 interface needs them; the complete registry is not generated up front.

Generated component source remains under the desktop renderer. V1 does not create `packages/ui`. A shared package is considered only when a second application has real reuse requirements.

The theme supports light, dark, and system preference. V1 break-window motion uses CSS and respects reduced-motion preferences; a separate animation framework is not added without a demonstrated need.

## Consequences

Restora gets accessible primitives and full source-level control over presentation.

CLI-generated components still require product-specific visual design and accessibility verification.

Renderer build configuration must integrate Tailwind's Vite plugin with electron-vite correctly.
