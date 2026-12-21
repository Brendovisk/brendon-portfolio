# Velocity marquee

Build a React client component with two endless rows of words moving in opposite directions. Scrolling or swiping speeds them up in proportion to scroll velocity and leans them with a skew.

## Behavior

- Resting speed: `speed` px/s (80). Row 1 runs left, row 2 runs right; row 2 is outlined text.
- Scroll velocity adds `|velocity| * 0.6` px/s and skews both rows up to ±14°; the boost decays smoothly (multiply by 0.04^dt).

## Build it

1. Each track renders its words twice in one inline-flex strip; wrapping the x offset into `[-half, 0]` with `gsap.utils.wrap` makes the loop seamless.
2. GSAP's `Observer` on `window` with `type: "wheel,touch,scroll"` feeds `self.velocityY` into a boost variable. This works whether the page scrolls or the component sits in a fixed overlay.
3. A `gsap.ticker` callback integrates offsets with the frame delta and sets `x`; a `quickTo` on `skewX` eases the lean.
4. Kill the Observer and ticker callback on cleanup; gate with `gsap.matchMedia()`.

## Parameters

`rows`, `speed`, `color`, `accent`, `background`.

## Accessibility

- Each row container has `role="marquee"` and an `aria-label` with its words; the moving strip is `aria-hidden`.
- Reduced motion: rows stay still.

## Acceptance checks

- No visible seam or jump when a row wraps.
- Speed returns to rest within about a second after scrolling stops.
