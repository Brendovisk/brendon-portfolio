# Image trail

Build a React client component where moving the pointer across a frame leaves a trail of images: one image drops every `stride` px of travel, pops in, then sinks and fades.

## Behavior

- A fixed pool of `<img>` elements (14) is recycled round-robin; each new print sits above the last (rising `z-index`).
- Each print: set at the pointer (centred), random rotation ±10°, scale 0.4 → 1 in 0.45s `expo.out`, then after 0.55s move 60px down, scale to 0.6 and fade out over 0.8s.
- No new print until the pointer has travelled `stride` px since the last one.
- Idle for 2 seconds: a ghost pointer traces a figure eight so the trail is visible in previews.

## Build it

1. `useGSAP` scoped to the frame; collect the pool with `gsap.utils.toArray("[data-print]", root)`.
2. On `pointermove`, convert to frame coordinates and call `drop(x, y)`. In `drop`, `gsap.killTweensOf(img)` before reusing it, then `gsap.set` + a short timeline.
3. Ghost pointer via `gsap.ticker.add`. Everything inside `gsap.matchMedia()` for reduced-motion gating and clean revert.
4. Default images can be inline SVG data URIs; accept an `images` prop for real photos.

## Parameters

`images`, `stride`, `background`.

## Accessibility

- Prints are decorative: `alt=""` and `pointer-events: none`.
- Reduced motion: no trail.

## Acceptance checks

- Fast movement never creates more than one print per stride; the pool never grows.
- Unmount kills tweens and removes the listener and ticker callback.
