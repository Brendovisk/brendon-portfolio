export const GLYPHS = " .:-=+*#%@";

/**
 * One level per glyph cell, from a photo drawn `cols` × `rows` px (RGBA, one pixel per cell, top row
 * first). Returns (level, alpha) byte pairs per cell, in the same order.
 *
 * Each cell's tone is pushed away from its neighbourhood's (an unsharp mask), so glasses and eyes stand
 * out from the skin around them, then stretched linearly between the figure's own darkest and brightest
 * cells (12th and 97th percentile), so shadows stay empty and the lit side carries the dense glyphs.
 */
export function cellLevels(rgba: Uint8ClampedArray, cols: number, rows: number): Uint8Array {
  const DETAIL = 2;
  const REACH = 4;
  const n = cols * rows;
  const luma = new Float32Array(n);
  const alpha = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    luma[i] = (0.2126 * rgba[i * 4] + 0.7152 * rgba[i * 4 + 1] + 0.0722 * rgba[i * 4 + 2]) / 255;
    alpha[i] = rgba[i * 4 + 3] / 255;
  }

  const sharp = new Float32Array(n);
  const opaque: number[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      let sum = 0;
      let weight = 0;
      for (let ny = Math.max(0, y - REACH); ny <= Math.min(rows - 1, y + REACH); ny++) {
        for (let nx = Math.max(0, x - REACH); nx <= Math.min(cols - 1, x + REACH); nx++) {
          sum += luma[ny * cols + nx] * alpha[ny * cols + nx];
          weight += alpha[ny * cols + nx];
        }
      }
      const mean = weight > 0 ? sum / weight : luma[i];
      sharp[i] = luma[i] + DETAIL * (luma[i] - mean);
      if (alpha[i] >= 0.5) opaque.push(sharp[i]);
    }
  }

  opaque.sort((a, b) => a - b);
  const lo = opaque[Math.floor((opaque.length - 1) * 0.12)] ?? 0;
  const hi = opaque[Math.ceil((opaque.length - 1) * 0.97)] ?? 1;
  const span = hi - lo;
  const out = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) {
    if (alpha[i] < 0.5) continue;
    // A flat figure has no range to stretch; draw it mid-weight.
    const v = span > 1e-6 ? (sharp[i] - lo) / span : 0.5;
    out[i * 2] = Math.round(Math.min(1, Math.max(0, v)) * 255);
    out[i * 2 + 1] = 255;
  }
  return out;
}

/**
 * Where a `srcW` × `srcH` cutout sits in a `boxW` × `boxH` box: as tall as the box times `zoom`, its top
 * `crop` (a fraction of its height) above the box's top edge, and centred across, so the framing is the same
 * at any width. What overflows is cut (the bottom, the shoulders of a narrow box); a wide box just leaves
 * transparent space at the sides.
 */
export function placePortrait(srcW: number, srcH: number, boxW: number, boxH: number, zoom = 1, crop = 0) {
  const h = boxH * zoom;
  const w = (srcW / srcH) * h;
  return { x: (boxW - w) / 2, y: 0 - crop * h, w, h };
}

/** Glyph cell size in CSS px for a portrait `width` px wide: about 80 columns, never under 5px. */
export function cellSize(width: number): number {
  return Math.max(5, Math.round(width / 80));
}

/** Radius of the cursor's push, in CSS px: a quarter of the portrait's width. */
export function pushRadius(width: number): number {
  return width * 0.25;
}

export type Push = {
  /** Pointer position, in the field's pixel space. */
  x: number;
  y: number;
  /** Pointer movement since the last step. */
  dx: number;
  dy: number;
  /** 0 to 1: how far the cursor is into the figure. */
  strength: number;
  radius: number;
};

/**
 * Steps a field of per-cell offsets (x, y pairs, row-major, `cols` per row, cells `cell` px wide) by
 * `dt` seconds. Each offset eases toward a push away from the cursor, plus a drag that follows its
 * movement; with no push it eases back to zero, so the type settles smoothly. Returns the largest offset.
 */
export function stepField(off: Float32Array, cols: number, cell: number, push: Push, dt: number): number {
  const ease = 1 - Math.pow(1 - 0.07, dt * 60);
  const reach = push.radius * push.radius;
  let max = 0;
  for (let i = 0; i < off.length / 2; i++) {
    const cx = ((i % cols) + 0.5) * cell;
    const cy = (Math.floor(i / cols) + 0.5) * cell;
    let tx = 0;
    let ty = 0;
    let fall = 0;
    if (push.strength > 0) {
      const ax = cx - push.x;
      const ay = cy - push.y;
      const d2 = ax * ax + ay * ay;
      fall = Math.exp(-d2 / reach) * push.strength;
      const d = Math.sqrt(d2) || 1;
      tx = (ax / d) * push.radius * 0.45 * fall;
      ty = (ay / d) * push.radius * 0.45 * fall;
    }
    const x = off[i * 2] + (tx - off[i * 2]) * ease + push.dx * fall * 0.3;
    const y = off[i * 2 + 1] + (ty - off[i * 2 + 1]) * ease + push.dy * fall * 0.3;
    off[i * 2] = x;
    off[i * 2 + 1] = y;
    max = Math.max(max, Math.abs(x), Math.abs(y));
  }
  return max;
}
