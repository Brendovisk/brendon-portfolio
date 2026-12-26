import { circleHitsBox, type Box, type Vec } from "./climb-math";

/** What a climber can do, in px: measured in the physics tests at the default settings, then scaled by reach. */
export type Moves = {
  potRadius: number;
  headRadius: number;
  /** How far up the hammer reaches from the pot's centre. */
  reach: number;
  /** How far above where it last stood the pot can lift itself, by a push or a pull-up onto a ledge. */
  rise: number;
  /** How far across from where it last stood it can hop or swing itself. */
  across: number;
};

export function movesFor(settings: { reach: number; potRadius: number; headRadius: number }): Moves {
  return {
    potRadius: settings.potRadius,
    headRadius: settings.headRadius,
    reach: settings.reach,
    rise: settings.reach * 0.85,
    across: settings.reach * 1.2,
  };
}

/** A run of spots on one row where the pot can stand, by its centre. */
export type Ledge = { y: number; from: number; to: number };

export type Route = {
  finishable: boolean;
  /** The spots the pot can stand on that it can get to from the start. */
  reached: Ledge[];
  highest: Vec;
};

const CELL = 8;
const BUCKET = 128;
// The solver lets bodies sink into each other by a pixel or two, so the pot squeezes through a little.
const SQUEEZE = 3;

const HOLD_WIDTH = 40;
const HOLD_THICKNESS = 16;
// How far a hold keeps from anything on the page, so it never reads as a stray crop mark beside a real one.
const HOLD_MARGIN = 24;
export const MOST_HOLDS = 80;

/**
 * Whether the pot can get from `start` up to page y `goal`. A coarse grid walk, not a simulation: never further
 * up or across from where it last stood than `moves` allow, finished where the hammer reaches the goal straight up.
 */
export function findRoute(
  terrain: readonly Box[],
  start: Vec,
  goal: number,
  width: number,
  height: number,
  moves: Moves,
): Route {
  const { finishable, reached, highest } = search(terrain, start, goal, width, height, moves, false);
  return { finishable, reached, highest };
}

/** The fewest holds to add, each right under a spot with nothing to stand on, so the climb can be finished. */
export function planHolds(
  terrain: readonly Box[],
  start: Vec,
  goal: number,
  width: number,
  height: number,
  moves: Moves,
): Route & { holds: Box[] } {
  return search(terrain, start, goal, width, height, moves, true);
}

function search(
  terrain: readonly Box[],
  start: Vec,
  goal: number,
  width: number,
  height: number,
  moves: Moves,
  addHolds: boolean,
) {
  const r = moves.potRadius - SQUEEZE;
  const buckets = new Map<number, Box[]>();
  const key = (bx: number, by: number) => by * 4096 + bx;
  for (const box of terrain) {
    const tilt = box.angle ? Math.max(box.right - box.left, box.bottom - box.top) / 2 : 0;
    for (let bx = Math.floor((box.left - tilt) / BUCKET); bx <= Math.floor((box.right + tilt) / BUCKET); bx++)
      for (let by = Math.floor((box.top - tilt) / BUCKET); by <= Math.floor((box.bottom + tilt) / BUCKET); by++) {
        const list = buckets.get(key(bx, by));
        if (list) list.push(box);
        else buckets.set(key(bx, by), [box]);
      }
  }
  const near = function* (c: Vec, radius: number) {
    for (let bx = Math.floor((c.x - radius) / BUCKET); bx <= Math.floor((c.x + radius) / BUCKET); bx++)
      for (let by = Math.floor((c.y - radius) / BUCKET); by <= Math.floor((c.y + radius) / BUCKET); by++)
        yield* buckets.get(key(bx, by)) ?? [];
  };
  // One-way lines never block the pot: it passes up through them, and only stands on them.
  const free = (c: Vec, radius: number) => {
    if (c.x < radius || c.x > width - radius || c.y > height - radius) return false;
    for (const box of near(c, radius)) if (!box.oneWay && circleHitsBox(c, radius, box)) return false;
    return true;
  };
  const onLine = (c: Vec) => {
    const foot = c.y + moves.potRadius;
    for (const box of near({ x: c.x, y: foot }, CELL))
      if (box.oneWay && box.top >= foot - 2 && box.top < foot + CELL && c.x >= box.left - 8 && c.x <= box.right + 8)
        return true;
    return false;
  };

  // The grid runs through the start, so the start is one of its spots.
  const left = -Math.floor((start.x - r) / CELL);
  const top = -Math.floor((start.y - r) / CELL);
  const cols = Math.floor((width - r - start.x) / CELL) - left + 1;
  const rows = Math.floor((height - r - start.y) / CELL) - top + 1;
  if (cols <= 0 || rows <= 0) return { finishable: false, reached: [], highest: { ...start }, holds: [] };
  const cells = cols * rows;
  const at = (i: number, j: number) => ({ x: start.x + (left + i) * CELL, y: start.y + (top + j) * CELL });
  const open = new Int8Array(cells).fill(-1);
  const fits = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= cols || j >= rows) return false;
    const n = j * cols + i;
    if (open[n] < 0) open[n] = free(at(i, j), r) ? 1 : 0;
    return open[n] === 1;
  };
  const stands = (i: number, j: number) => fits(i, j) && (!fits(i, j + 1) || onLine(at(i, j)));
  const holdUnder = (c: Vec): Box => {
    const y = c.y + moves.potRadius + 1;
    return {
      left: c.x - HOLD_WIDTH / 2,
      right: c.x + HOLD_WIDTH / 2,
      top: y,
      bottom: y + HOLD_THICKNESS,
      oneWay: true,
    };
  };
  const holdFits = (c: Vec) => {
    const y = c.y + moves.potRadius + 1 + HOLD_THICKNESS / 2;
    const radius = HOLD_THICKNESS / 2 + HOLD_MARGIN;
    for (const dx of [-HOLD_WIDTH / 2, 0, HOLD_WIDTH / 2]) {
      const p = { x: c.x + dx, y };
      if (p.x < radius || p.x > width - radius) return false;
      for (const box of near(p, radius)) if (circleHitsBox(p, radius, box)) return false;
    }
    return true;
  };

  // Each spot is a state twice over: as it is (index n) and with a hold added under it (n + cells). Each state
  // keeps the fewest holds it took to get there, then the highest y the pot may still lift to (a higher
  // ceiling wins), where it last stood and the holds on the way, as the last of a chain that only grows.
  const holds = new Int16Array(cells * 2).fill(MOST_HOLDS + 1);
  const ceiling = new Float64Array(cells * 2).fill(Infinity);
  const stoodAt = new Float64Array(cells * 2);
  const chain = new Int32Array(cells * 2).fill(-1);
  const chained: { cell: number; previous: number }[] = [];
  const queues: number[][] = Array.from({ length: MOST_HOLDS + 2 }, () => []);
  const first = -top * cols - left;
  holds[first] = 0;
  ceiling[first] = start.y - moves.rise;
  stoodAt[first] = start.x;
  open[first] = 1;
  queues[0].push(first);
  const offer = (state: number, count: number, lid: number, from: number, link: number) => {
    if (count > holds[state] || (count === holds[state] && lid >= ceiling[state])) return;
    holds[state] = count;
    ceiling[state] = lid;
    stoodAt[state] = from;
    chain[state] = link;
    queues[count].push(state);
  };

  const headClear = (x: number, y: number) => {
    for (let hy = y; hy >= goal + moves.headRadius; hy -= moves.headRadius / 2)
      if (!free({ x, y: hy }, moves.headRadius)) return false;
    return true;
  };
  const finishes = (c: Vec) => c.y - moves.potRadius <= goal || (c.y - goal <= moves.reach && headClear(c.x, c.y));

  let end = -1;
  let highest = { ...start };
  const standing = new Set<number>();
  for (let count = 0; count <= MOST_HOLDS && end < 0; count++) {
    const queue = queues[count];
    for (let q = 0; q < queue.length && end < 0; q++) {
      const state = queue[q];
      if (holds[state] !== count) continue;
      const n = state % cells;
      const held = state >= cells;
      const i = n % cols;
      const j = (n - i) / cols;
      const c = at(i, j);
      // The hammer reaches up from where the pot stands: while lifting, it's pushing down instead.
      if (held || stands(i, j)) {
        if (!held) standing.add(n);
        if (c.y < highest.y) highest = c;
        if (finishes(c)) end = state;
      }
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (!fits(ni, nj)) continue;
          const spot = at(ni, nj);
          let lid = ceiling[state];
          let from = stoodAt[state];
          if (stands(ni, nj) && spot.y - moves.rise < lid) {
            lid = spot.y - moves.rise;
            from = spot.x;
          }
          if (spot.y < lid || Math.abs(spot.x - from) > moves.across) continue;
          offer(nj * cols + ni, count, lid, from, chain[state]);
        }
      if (addHolds && !held && count < MOST_HOLDS && !stands(i, j) && holdFits(c) && holds[n + cells] > count + 1)
        offer(n + cells, count + 1, c.y - moves.rise, c.x, chained.push({ cell: n, previous: chain[state] }) - 1);
    }
  }

  const reached: Ledge[] = [];
  for (const n of [...standing].sort((a, b) => a - b)) {
    const i = n % cols;
    const { x, y } = at(i, (n - i) / cols);
    const last = reached[reached.length - 1];
    if (last && last.y === y && x - last.to <= CELL) last.to = x;
    else reached.push({ y, from: x, to: x });
  }
  const added: Box[] = [];
  for (let link = end >= 0 ? chain[end] : -1; link >= 0; link = chained[link].previous) {
    const n = chained[link].cell;
    const i = n % cols;
    added.push(holdUnder(at(i, (n - i) / cols)));
  }
  return { finishable: end >= 0, reached, highest, holds: added.reverse() };
}
