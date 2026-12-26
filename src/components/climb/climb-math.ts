export type Vec = { x: number; y: number };
/**
 * In page px. A tilted box is given unturned, with `angle` (radians, clockwise) about its centre.
 * A `oneWay` box is solid only from above.
 */
export type Box = { left: number; top: number; right: number; bottom: number; angle?: number; oneWay?: boolean };

export function above(c: Vec, r: number, box: Box): boolean {
  return c.y + r <= box.top + 3;
}

export type Moving = { position: Vec; velocity: Vec; give: number };

/**
 * Keeps two bodies at most `max` apart like a rigid handle, sharing the correction by `give` (inverse mass,
 * 0 for a held body). Null when they're within reach.
 */
export function limitReach(a: Moving, b: Moving, max: number): [Moving, Moving] | null {
  const dx = b.position.x - a.position.x;
  const dy = b.position.y - a.position.y;
  const distance = Math.hypot(dx, dy);
  const give = a.give + b.give;
  if (distance <= max || give <= 0) return null;
  const n = { x: dx / distance, y: dy / distance };
  const gap = distance - max;
  const parting = Math.max(0, (b.velocity.x - a.velocity.x) * n.x + (b.velocity.y - a.velocity.y) * n.y);
  const move = (body: Moving, sign: number): Moving => {
    const share = (sign * body.give) / give;
    return {
      ...body,
      position: { x: body.position.x + n.x * gap * share, y: body.position.y + n.y * gap * share },
      velocity: { x: body.velocity.x + n.x * parting * share, y: body.velocity.y + n.y * parting * share },
    };
  };
  return [move(a, 1), move(b, -1)];
}

export function clampReach({ x, y }: Vec, min: number, max: number): Vec {
  const length = Math.hypot(x, y);
  if (length < 1e-6) return { x: 0, y: -min };
  const clamped = Math.max(min, Math.min(max, length));
  return { x: (x / length) * clamped, y: (y / length) * clamped };
}

// A line of text split across text nodes (links, emphasis) becomes one ledge; a headline and the small print
// beside it stay apart.
export function mergeLines(boxes: readonly Box[], gap = 8): Box[] {
  const sorted = [...boxes].sort((a, b) => a.top - b.top || a.left - b.left);
  const merged: Box[] = [];
  for (const box of sorted) {
    const line = merged.find((m) => {
      const overlap = Math.min(m.bottom, box.bottom) - Math.max(m.top, box.top);
      const shorter = Math.min(m.bottom - m.top, box.bottom - box.top);
      const taller = Math.max(m.bottom - m.top, box.bottom - box.top);
      return (
        overlap > shorter * 0.6 && taller <= shorter * 1.5 && box.left <= m.right + gap && box.right >= m.left - gap
      );
    });
    if (line) {
      line.left = Math.min(line.left, box.left);
      line.right = Math.max(line.right, box.right);
      line.top = Math.min(line.top, box.top);
      line.bottom = Math.max(line.bottom, box.bottom);
    } else merged.push({ ...box });
  }
  return merged;
}

export function borderBoxes(
  box: Box,
  widths: { top: number; right: number; bottom: number; left: number },
  min = 3,
): Box[] {
  const sides: Box[] = [];
  if (widths.top >= min) sides.push({ ...box, bottom: box.top + widths.top });
  if (widths.bottom >= min) sides.push({ ...box, top: box.bottom - widths.bottom });
  if (widths.left >= min) sides.push({ ...box, right: box.left + widths.left });
  if (widths.right >= min) sides.push({ ...box, left: box.right - widths.right });
  return sides;
}

/** Cuts a text line box, which holds the whole `font` ascent and descent, down to its letters' `ink`. */
export function inkBand(
  line: Box,
  font: { ascent: number; descent: number },
  ink: { ascent: number; descent: number },
): Box {
  const baseline = line.top + (line.bottom - line.top - font.ascent - font.descent) / 2 + font.ascent;
  const top = Math.max(line.top, baseline - ink.ascent);
  const bottom = Math.min(line.bottom, baseline + ink.descent);
  return bottom > top ? { ...line, top, bottom } : line;
}

export function thicken(box: Box, min: number): Box {
  const w = box.right - box.left;
  const h = box.bottom - box.top;
  const cx = (box.left + box.right) / 2;
  const cy = (box.top + box.bottom) / 2;
  const half = min / 2;
  if (w <= h && w < min) return { ...box, left: cx - half, right: cx + half };
  if (h < w && h < min) return { ...box, top: cy - half, bottom: cy + half };
  return box;
}

/** Tilt is ignored. */
export function intersect(a: Box, b: Box): Box | null {
  const box = {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
  return box.right > box.left && box.bottom > box.top ? box : null;
}

/** A section's colour behind its content, rather than an object. Something small (a label, a button) is an object. */
export function isBackdrop(box: Box, hasContent: boolean, max = { width: 480, height: 240 }): boolean {
  return hasContent && (box.right - box.left > max.width || box.bottom - box.top > max.height);
}

/** Scroll position that keeps the pot at `height` down the screen (0 top, 1 bottom), within the page. */
export function cameraTarget(potY: number, viewport: number, page: number, height = 0.55): number {
  return Math.max(0, Math.min(page - viewport, potY - viewport * height));
}

export function rotationOf(transform: string): number {
  const values = /^matrix(?:3d)?\(([^)]+)\)$/.exec(transform.trim())?.[1].split(",").map(Number);
  if (!values || values.length < 2 || values.some(Number.isNaN)) return 0;
  return Math.atan2(values[1], values[0]);
}

export function climbed(startY: number, goalY: number, y: number): number {
  if (startY === goalY) return 1;
  return Math.max(0, Math.min(1, (startY - y) / (startY - goalY)));
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// A slant flatter than this still counts as a floor to start on.
const FLAT = 0.1;

function frameOf(box: Box) {
  const cx = (box.left + box.right) / 2;
  const cy = (box.top + box.bottom) / 2;
  const cos = Math.cos(-(box.angle ?? 0));
  const sin = Math.sin(-(box.angle ?? 0));
  return (p: Vec): Vec => ({ x: (p.x - cx) * cos - (p.y - cy) * sin, y: (p.x - cx) * sin + (p.y - cy) * cos });
}

export function circleHitsBox(c: Vec, r: number, box: Box): boolean {
  const { x, y } = frameOf(box)(c);
  const hw = (box.right - box.left) / 2;
  const hh = (box.bottom - box.top) / 2;
  return Math.hypot(x - Math.max(-hw, Math.min(x, hw)), y - Math.max(-hh, Math.min(y, hh))) < r;
}

/** The lowest spot on one of `xs` where a circle rests on something level, with `headroom` px clear above it. */
export function restingSpot(
  terrain: readonly Box[],
  xs: readonly number[],
  r: number,
  floor: number,
  headroom = 0,
): Vec | null {
  const free = (spot: Vec) => !terrain.some((box) => circleHitsBox(spot, r, box));
  const clear = (spot: Vec) => {
    for (let lift = r; lift <= headroom; lift += r) if (!free({ x: spot.x, y: spot.y - lift })) return false;
    return true;
  };
  let best: Vec | null = null;
  for (const x of xs) {
    const tops = terrain
      .filter((box) => Math.abs(box.angle ?? 0) < FLAT && box.left <= x && box.right >= x && box.top <= floor)
      .map((box) => box.top);
    for (const top of [floor, ...tops].sort((a, b) => b - a)) {
      const spot = { x, y: top - r - 1 };
      if (best && spot.y <= best.y) break;
      if (spot.y > r && free(spot) && clear(spot)) {
        best = spot;
        break;
      }
    }
  }
  return best;
}

export function startColumns(left: number, right: number, r: number, step = r): number[] {
  const middle = (left + right) / 2;
  const xs: number[] = [];
  for (let offset = 0; offset <= (right - left) / 2; offset += step)
    for (const x of offset ? [middle - offset, middle + offset] : [middle])
      if (x > left + r && x < right - r) xs.push(x);
  return xs;
}

export function summit(terrain: readonly Box[], width: number): number {
  const ledges = terrain.filter((box) => box.right - box.left >= width && Math.abs(box.angle ?? 0) < FLAT);
  return ledges.length ? Math.max(0, Math.min(...ledges.map((box) => box.top))) : 0;
}

// Below this sliding speed (px per step) a contact can grip again.
const STICK_SPEED = 0.6;

export type Touch = { normals: Vec[]; at: Vec; missed: number };

// The solver drops a contact for a step whenever it nudges a body clear by a hair, and with it the friction
// holding the body: a lost contact is kept a few steps while the body stays within `gap` px of it.
export function keepTouch(last: Touch | null, normals: Vec[], at: Vec, steps = 3, gap = 1.5): Touch {
  if (normals.length) return { normals, at, missed: 0 };
  if (!last?.normals.length || last.missed >= steps) return { normals: [], at, missed: 0 };
  const near = last.normals.every((n) => (at.x - last.at.x) * n.x + (at.y - last.at.y) * n.y < gap);
  return near ? { ...last, missed: last.missed + 1 } : { normals: [], at, missed: 0 };
}

/**
 * Coulomb friction against a surface with unit normal `n`, pointing at the body. `force` includes gravity;
 * `velocity` is in px per step, and `dt2` turns force / mass into px per step. A sliding body is braked
 * against the push along the surface too, never past a stop. `stick`: cancel whatever slide is left.
 */
export function contactFriction(
  force: Vec,
  velocity: Vec,
  n: Vec,
  mass: number,
  holdMu: number,
  slideMu: number,
  dt2: number,
): { force: Vec; stick: boolean } {
  const pressing = -(force.x * n.x + force.y * n.y);
  if (pressing <= 0) return { force: { x: 0, y: 0 }, stick: false };
  const t = { x: -n.y, y: n.x };
  const along = force.x * t.x + force.y * t.y;
  const sliding = velocity.x * t.x + velocity.y * t.y;
  if (Math.abs(sliding) < STICK_SPEED && Math.abs(along) <= holdMu * pressing)
    return { force: { x: -along * t.x, y: -along * t.y }, stick: true };
  if (sliding === 0) return { force: { x: 0, y: 0 }, stick: false };
  const toStop = (Math.abs(sliding) * mass) / dt2 + along * Math.sign(sliding);
  const brake = Math.min(slideMu * pressing, Math.max(0, toStop)) * -Math.sign(sliding);
  return { force: { x: brake * t.x, y: brake * t.y }, stick: false };
}

/**
 * Where a circle moving `from` → `to` first meets `box` (fraction `t`, face normal), when the move is so fast
 * its centre would cross into the box, which the solver no longer catches. Null otherwise.
 */
export function sweep(from: Vec, to: Vec, r: number, box: Box): { t: number; normal: Vec } | null {
  const angle = box.angle ?? 0;
  const local = frameOf(box);
  const a = local(from);
  const b = local(to);
  const d = { x: b.x - a.x, y: b.y - a.y };
  const half = { x: (box.right - box.left) / 2, y: (box.bottom - box.top) / 2 };

  // The fractions of the move spent inside the box grown by `grow` on every side, axis by axis.
  const slab = (grow: number) => {
    let enter = -Infinity;
    let leave = Infinity;
    let axis: "x" | "y" = "x";
    for (const k of ["x", "y"] as const) {
      const h = half[k] + grow;
      if (Math.abs(d[k]) < 1e-9) {
        if (Math.abs(a[k]) > h) return null;
        continue;
      }
      const t1 = (-h - a[k]) / d[k];
      const t2 = (h - a[k]) / d[k];
      const near = Math.min(t1, t2);
      if (near > enter) {
        enter = near;
        axis = k;
      }
      leave = Math.min(leave, Math.max(t1, t2));
    }
    return enter <= leave && leave >= 0 && enter <= 1 ? { enter, axis } : null;
  };

  if (!slab(0)) return null;
  const outer = slab(r)!;
  let t = outer.enter;
  let axis = outer.axis;
  let side = -Math.sign(d[axis]);
  if (t < 0) {
    // Already touching at the start: push out through the side it's nearest.
    t = 0;
    axis = half.x - Math.abs(a.x) < half.y - Math.abs(a.y) ? "x" : "y";
    side = Math.sign(a[axis]) || 1;
  }
  const n = axis === "x" ? { x: side, y: 0 } : { x: 0, y: side };
  return {
    t,
    normal: { x: n.x * Math.cos(angle) - n.y * Math.sin(angle), y: n.x * Math.sin(angle) + n.y * Math.cos(angle) },
  };
}

/** In ms. */
export const ENTRANCE = { drop: 520, shake: 440, pause: 140, rise: 560 };
const ENTRANCE_MS = ENTRANCE.drop + ENTRANCE.shake + ENTRANCE.pause + ENTRANCE.rise;

export type Entrance = {
  pot: Vec;
  /** Radians, clockwise. */
  tilt: number;
  /** The jar's height scale. */
  squash: number;
  /** How far down in the jar the figure still is, in px. */
  sink: number;
  done: boolean;
};

/** `t` ms in: the jar falls from `from` to `to`, squashes and wobbles, and the figure rises out from `depth` px. */
export function entrance(t: number, from: Vec, to: Vec, depth: number): Entrance {
  const rest = { pot: to, tilt: 0, squash: 1, sink: depth, done: false };
  if (t < ENTRANCE.drop) {
    const p = Math.max(0, t) / ENTRANCE.drop;
    return { ...rest, pot: { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p * p } };
  }
  const landed = t - ENTRANCE.drop;
  if (landed < ENTRANCE.shake) {
    const q = landed / ENTRANCE.shake;
    return {
      ...rest,
      tilt: 0.16 * Math.sin(q * Math.PI * 6) * (1 - q),
      squash: 1 - 0.2 * Math.max(0, 1 - q * 4),
    };
  }
  const rising = t - ENTRANCE.drop - ENTRANCE.shake - ENTRANCE.pause;
  if (rising <= 0) return rest;
  if (t >= ENTRANCE_MS) return { ...rest, sink: 0, done: true };
  const x = rising / ENTRANCE.rise - 1;
  const out = 1 + 2.4 * x ** 3 + 1.4 * x ** 2;
  return { ...rest, sink: depth * (1 - out) };
}
