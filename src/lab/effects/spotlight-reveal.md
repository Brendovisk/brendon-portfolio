# Spotlight reveal

Build a React client component with two stacked full-size layers. The top layer is hidden except inside a circle that follows the pointer; pressing widens the circle.

## Behavior

- Base layer: dark background, low-contrast text. Top layer: inverted colours (accent background, ink text) and a different line of text.
- Both texts break into the same lines (explicit `\n` with `white-space: pre-line`, similar line lengths) so the hidden words sit exactly where the visible ones are.
- The circle eases toward the pointer (0.5s `power3.out`). Pointer down grows the radius to 2.6× (0.6s `expo.out`); pointer up shrinks it back.
- Idle for 2 seconds: the light sweeps on its own so the hidden line shows in previews.

## Build it

1. The circle is a window, not a mask: an absolutely positioned square of side `2 × M` (M = the largest radius, `radius × 2.6`), `border-radius: 50%`, `overflow: hidden`, `will-change: transform`, hidden until the first pointer position. The top layer sits inside it at the root's full size, `transform-origin: 0 0`, `will-change: transform`.
2. Keep a plain object `{ x, y, r }`; drive it with `gsap.quickTo` on `x` and `y` and regular tweens on `r`. In `onUpdate`, with `s = r / M`, set the window to `translate(x − M, y − M) scale(s)` and the layer to `translate(M − x / s, M − y / s) scale(1 / s)`, so the layer stays exactly in place while the window moves and grows.
   Moving it is then pure compositing. Animating a `mask-image` or `clip-path` instead, or CSS variables on the layer, repaints or restyles the whole layer every frame.
3. Ghost pointer through `gsap.ticker`; all of it inside `gsap.matchMedia()`.

## Parameters

`text`, `hidden`, `radius`, `base`, `baseText`, `reveal`, `revealText`.

## Accessibility

- The top layer is `aria-hidden`; expose its text once with a visually hidden element so the hidden line is still read.
- Reduced motion: no spotlight; the base layer stays as is.

## Acceptance checks

- The edge of the circle is crisp, not blurry; the light lags the pointer slightly.
- Releasing the pointer anywhere (even outside the frame) shrinks the circle.
- Following the pointer causes no paint (check the Rendering panel's paint flashing).
