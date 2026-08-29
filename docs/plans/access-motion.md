# Access flow motion plan

Status: selected for implementation

Audit commit: `93bcf59`

## Purpose

Motion should explain the one-time entrance choice and provide tactile button feedback. Search results, credentials, status data, and frequently used navigation stay visually stable.

## Current findings

- `frontend/src/components/ui/Button.tsx` uses `transition-all`, which can animate unintended layout properties.
- `frontend/src/app/page.tsx` animates a static card shadow on hover without a product purpose.
- `frontend/src/components/search/SearchForm.tsx` and the results empty state combine `transition-all`, borders, gradients, and vertical movement.
- Result status indicators loop continuously even though text already communicates status.

## Chosen behavior

- Buttons transition only `background-color`, `border-color`, `color`, `box-shadow`, and `transform` for 120 ms. Pointer press uses `scale(0.97)` and is gated to fine pointers.
- Switching between an entrance card and its form uses an occasional 250 ms `opacity` plus `translateY(8px)` entrance with `cubic-bezier(0.23, 1, 0.32, 1)`.
- Reduced motion removes translation and preserves only a short opacity/color transition.
- Result progress and status remain static; no pulse, ping, shimmer, card lift, or decorative loop is added.

## Acceptance criteria

- No `transition-all`, UI `ease-in`, layout-property animation, or scale larger than 1.02 appears in changed frontend code.
- All interactive targets are at least 44 by 44 CSS pixels.
- Movement has a `prefers-reduced-motion` alternative.
- Hover/press transforms run only for `(hover: hover) and (pointer: fine)`.
