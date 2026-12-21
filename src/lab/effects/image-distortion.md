# Rippled image

Build a React client component that draws an image in a WebGL fragment shader: concentric ripples spread from the pointer, the image zooms slightly, and red/blue channels split apart while hovered.

## Behavior

- Hover eases a `uHover` uniform from 0 to 1; the pointer position is smoothed toward its target each frame.
- Ripple: `sin(dist * 32 - time * 6) * exp(-dist * 5) * 0.025 * hover`, applied along the direction away from the pointer.
- Zoom in by 6% at full hover; RGB split = `hover * 0.006 + |ripple| * 0.5` horizontally.
- Idle for 2 seconds: a ghost pointer circles at 70% hover so previews show the effect.

## Build it

- Use raw WebGL2: one fullscreen triangle (`[-1,-1, 3,-1, -1,3]`) and a fragment shader; no three.js needed.
- Size the drawing buffer from `clientWidth * min(devicePixelRatio, 2)` in a `ResizeObserver`.
- Animate only while on screen: an `IntersectionObserver` starts and stops the `requestAnimationFrame` loop (guard against starting two loops).
- Delete textures, buffers, VAOs, framebuffers and programs on unmount.
- Fit the image like `object-fit: cover` with a `uCover` scale: `ratio = canvasAspect / imageAspect`, then `ratio > 1 ? (1, 1/ratio) : (ratio, 1)` applied to `vUv - 0.5`.
- Upload with `UNPACK_FLIP_Y_WEBGL` and `MIRRORED_REPEAT` wrapping so ripples near the edges don't smear.
- Default texture: a poster drawn on a 2D canvas; accept `src` for a real (CORS-enabled) image.

## Parameters

`src`, `label`, `background`.

## Accessibility

- The canvas has `role="img"` and an `aria-label` describing the image.
- Reduced motion: draw a single undistorted frame; no loop.

## Acceptance checks

- The image is never stretched at any frame aspect ratio.
- No WebGL errors after unmount; the loop stops when scrolled off screen.
