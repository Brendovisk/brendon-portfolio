# Grid distortion

Build a React client component where an image is displaced by a coarse grid: the pointer's velocity pushes the grid cells near it, and they relax back each frame, giving a blocky, liquid smear.

## Behavior

- Grid of `grid × grid` cells (18). Each cell holds a 2D offset in −1…1.
- Every frame: `offset = offset * relaxation + pointerVelocity * falloff * 6`, where `falloff = max(0, 1 - distance / radius)` in aspect-corrected space; clamp to −1…1.
- The shader samples the image at `uv - offset * 0.12` and splits RGB by `|offset| * 0.01`.
- Idle for 2 seconds: a ghost pointer sweeps.

## Build it

- Use raw WebGL2: one fullscreen triangle (`[-1,-1, 3,-1, -1,3]`) and a fragment shader; no three.js needed.
- Size the drawing buffer from `clientWidth * min(devicePixelRatio, 2)` in a `ResizeObserver`.
- Animate only while on screen: an `IntersectionObserver` starts and stops the `requestAnimationFrame` loop (guard against starting two loops).
- Delete textures, buffers, VAOs, framebuffers and programs on unmount.
- Keep offsets in a `Float32Array` on the CPU; encode to a `Uint8Array` RGBA texture (`byte = (offset * 0.5 + 0.5) * 255`) and upload with `texSubImage2D` each frame. Decode in the shader with `(tex.rg - 0.5) * 2.0`.
- `NEAREST` filtering on the grid texture keeps the gridded look; `LINEAR` gives a smooth warp instead.
- `UNPACK_FLIP_Y_WEBGL` is global state: set it to `false` before every grid upload, because an image upload may have set it to `true`.
- Cover-fit the image as in any WebGL image: `ratio = canvasAspect / imageAspect`.

## Parameters

`src`, `label`, `grid`, `radius`, `relaxation`, `background`.

## Accessibility

- The canvas has `role="img"` and an `aria-label`.
- Reduced motion: one undistorted frame.

## Acceptance checks

- A still pointer causes no distortion; distortion is proportional to speed.
- The grid settles fully within about a second.
