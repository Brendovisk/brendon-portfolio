# ASCII field

Build a React client component that renders a moving metaball field as ASCII art, entirely in a fragment shader: each screen cell picks a glyph from a font atlas by brightness.

## Behavior

- Cells are `cell` CSS px square (12). Glyph ramp from empty to dense: ` .:-=+*#%@`.
- The field: three drifting blobs plus one at the pointer (`r² / d²` falloff), plus a soft wave interference.
- Colour by brightness: lead grey → paper white, and the brightest cells turn accent red.
- Idle for 2 seconds: the pointer blob wanders on its own.

## Build it

- Use raw WebGL2: one fullscreen triangle (`[-1,-1, 3,-1, -1,3]`) and a fragment shader; no three.js needed.
- Size the drawing buffer from `clientWidth * min(devicePixelRatio, 2)` in a `ResizeObserver`.
- Animate only while on screen: an `IntersectionObserver` starts and stops the `requestAnimationFrame` loop (guard against starting two loops).
- Delete textures, buffers, VAOs, framebuffers and programs on unmount.
- Atlas: draw every glyph side by side on a 2D canvas (64px cells, white on black, monospace bold), upload it once with `UNPACK_FLIP_Y_WEBGL`.
- In the shader: `cell = floor(gl_FragCoord.xy / uCell)`, `inCell = fract(...)`; evaluate the field at the cell centre in aspect-corrected space; `index = floor(lum * glyphCount)`; sample the atlas at `((index + inCell.x) / glyphCount, inCell.y)`.
- Output premultiplied colour so the background shows between glyphs.

## Parameters

`glyphs`, `cell`, `background`.

## Accessibility

- Decorative (`aria-hidden`).
- Reduced motion: one still frame.

## Acceptance checks

- Glyphs are upright and crisp at 1× and 2× pixel ratios.
- Changing `cell` changes the grid density without distorting glyphs.
