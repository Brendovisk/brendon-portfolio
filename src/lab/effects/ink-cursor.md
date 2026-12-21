# Ink cursor

Build a React client component where the pointer leaves red ink that spreads, drifts and fades, using a ping-pong simulation on the GPU.

## Behavior

- Moving the pointer deposits ink proportional to its speed (a Gaussian splat, radius ~0.04 of the frame height).
- Each frame the ink field is advected by a slow sinusoidal flow, blurred with a 5-tap kernel and multiplied by `persistence^(dt*60)` (0.96) so the fade is frame-rate independent.
- The ink is composited over the page with premultiplied alpha; text behind it stays visible.
- Idle for 2 seconds: a ghost pointer draws loops.

## Build it

- Use raw WebGL2: one fullscreen triangle (`[-1,-1, 3,-1, -1,3]`) and a fragment shader; no three.js needed.
- Size the drawing buffer from `clientWidth * min(devicePixelRatio, 2)` in a `ResizeObserver`.
- Animate only while on screen: an `IntersectionObserver` starts and stops the `requestAnimationFrame` loop (guard against starting two loops).
- Delete textures, buffers, VAOs, framebuffers and programs on unmount.
- Two textures + framebuffers at 35% of the canvas resolution. Prefer `RGBA16F`/`HALF_FLOAT` when `EXT_color_buffer_float` is available (smooth fades); fall back to `RGBA8`.
- Pass 1 (sim): read the previous texture, write the other; swap. Pass 2 (display): draw the latest texture to the canvas as `vec4(color * a, a)` with `a = smoothstep(0.02, 0.8, ink) * 0.9`.
- Pointer velocity = this frame's uv minus last frame's uv; zero on the first frame.

## Parameters

`ink` (rgb 0–1), `persistence`, `background`, `text`.

## Accessibility

- The canvas is decorative (`aria-hidden`).
- Reduced motion: no simulation at all.

## Acceptance checks

- Ink never fills the frame permanently; it fades out within a few seconds of stillness.
- Works without the float extension (byte targets), just with more banding.
