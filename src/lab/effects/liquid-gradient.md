# Liquid gradient

Build a React client component with a slowly flowing, liquid colour field made in a fragment shader by domain-warped fractal noise, mapped onto a four-colour palette. The pointer pulls the flow.

## Behavior

- Colours go from darkest to brightest: ink, metal, accent, paper. The accent appears in the folds of the flow; paper only in small highlights.
- The flow is slow (time × 0.12). Near the pointer, the warp is pushed, so the liquid visibly bends around it.
- Film grain (±1.5%) hides banding.

## Build it

- Use raw WebGL2: one fullscreen triangle (`[-1,-1, 3,-1, -1,3]`) and a fragment shader; no three.js needed.
- Size the drawing buffer from `clientWidth * min(devicePixelRatio, 2)` in a `ResizeObserver`.
- Animate only while on screen: an `IntersectionObserver` starts and stops the `requestAnimationFrame` loop (guard against starting two loops).
- Delete textures, buffers, VAOs, framebuffers and programs on unmount.
- Value noise + 5-octave fbm with a rotation matrix between octaves.
- Two levels of domain warping: `q = fbm2(p ± t)`, `r = fbm2(p + 4q + offsets ± pull)`, `f = fbm(p + 4r)`, where `pull = exp(-|p - pointer|² * 1.5)`.
- Colour: mix ink→metal by `f`, toward accent by `f * |q|`, toward paper by `f + 0.25 r.x`.
- Render at device pixel ratio 1; the field is soft and this halves the cost on retina screens.
- Put a CSS radial-gradient behind the canvas as a fallback when WebGL2 is unavailable.

## Parameters

`palette` (4 rgb triplets), `speed`.

## Accessibility

- Decorative (`aria-hidden`).
- Reduced motion: draw one frame at a fixed time.

## Acceptance checks

- No visible tiling or repeating pattern; no banding in dark areas.
- Sustains 60fps on a laptop integrated GPU at full-screen size.
