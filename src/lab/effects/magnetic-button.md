# Magnetic button

Build a React client component: a call-to-action link that leans toward the cursor once the pointer comes within a radius of it, and springs back with an elastic ease when the pointer leaves.

## Behavior

- The button follows `strength` (default 0.4) of the pointer's offset from its centre while the pointer is within `radius` px of its edge.
- The label inside moves half as far again, which reads as depth.
- Leaving the radius returns both to rest with `elastic.out(1, 0.35)`.
- With no pointer activity for 2 seconds, a ghost cursor orbits the button so the effect is visible in previews.

## Build it

1. Use GSAP with `@gsap/react`'s `useGSAP` scoped to the wrapper. Create `gsap.quickTo` setters for the button's and the label's `x`/`y` (duration ~0.6, `power3.out`).
2. On `pointermove` over the wrapper, compute the offset from the button centre; inside the reach, feed the quickTo setters; when the pointer exits the reach, tween both back to 0 with the elastic ease.
3. The idle ghost cursor runs from `gsap.ticker` and calls the same function with a Lissajous position.
4. Wrap all of it in `gsap.matchMedia()` under `(prefers-reduced-motion: no-preference)` so it reverts cleanly.

## Parameters

`label`, `href`, `radius`, `strength`, `accent`, `ink`, `background`.

## Accessibility

- It is a real `<a>`; focus and keyboard activation are untouched. Keep a visible focus ring.
- Reduced motion: the button stays still.

## Acceptance checks

- The pull starts at the radius, not only on hover; release springs back without jitter.
- No listeners or ticker callbacks remain after unmount.
