# Spotlight reveal

Build a React client component with two stacked full-size layers. The top layer is hidden except inside a circle that follows the pointer; pressing widens the circle.

## Behavior

- Base layer: dark background, low-contrast text. Top layer: inverted colours (accent background, ink text) and a different line of text.
- Both texts break into the same lines (explicit `\n` with `white-space: pre-line`, similar line lengths) so the hidden words sit exactly where the visible ones are.
- The circle eases toward the pointer (0.5s `power3.out`). Pointer down grows the radius to 2.6× (0.6s `expo.out`); pointer up shrinks it back.
- Idle for 2 seconds: the light sweeps on its own so the hidden line shows in previews.

## Build it

1. Top layer style: `mask-image: radial-gradient(circle var(--r) at var(--x) var(--y), #000 98%, transparent 100%)` (plus `-webkit-mask-image`). Default the variables so the top layer is fully hidden before any motion.
2. Keep a plain object `{ x, y, r }`; drive it with `gsap.quickTo` on `x` and `y` and regular tweens on `r`, writing the CSS variables in `onUpdate`.
3. Ghost pointer through `gsap.ticker`; all of it inside `gsap.matchMedia()`.

## Parameters

`text`, `hidden`, `radius`, `base`, `baseText`, `reveal`, `revealText`.

## Accessibility

- The masked layer is `aria-hidden`; expose its text once with a visually hidden element so the hidden line is still read.
- Reduced motion: no spotlight; the base layer stays as is.

## Acceptance checks

- The edge of the circle is crisp, not blurry; the light lags the pointer slightly.
- Releasing the pointer anywhere (even outside the frame) shrinks the circle.
