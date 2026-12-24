import { describe, expect, it } from "vitest";
import { cellLevels, cellSize, GLYPHS, placePortrait, pushRadius, stepField, type Push } from "./ascii";

function pixels(values: [number, number][]) {
  return new Uint8ClampedArray(values.flatMap(([grey, alpha]) => [grey, grey, grey, alpha]));
}

describe("cellLevels", () => {
  const level = (out: Uint8Array, i: number) => out[i * 2];
  const opaque = (out: Uint8Array, i: number) => out[i * 2 + 1] === 255;

  it("leaves transparent cells empty, so the background is never drawn", () => {
    const out = cellLevels(
      pixels([
        [200, 0],
        [60, 255],
        [180, 255],
      ]),
      3,
      1,
    );
    expect(opaque(out, 0)).toBe(false);
    expect(opaque(out, 1)).toBe(true);
  });

  it("spans the whole ramp, from the subject's darkest cell to its brightest", () => {
    const out = cellLevels(
      pixels([
        [60, 255],
        [120, 255],
        [180, 255],
      ]),
      3,
      1,
    );
    expect(level(out, 0)).toBe(0);
    expect(Math.abs(level(out, 1) - 128)).toBeLessThan(40);
    expect(level(out, 2)).toBe(255);
  });

  it("keeps a large shadow dark beside a small lit area", () => {
    const shadow = Array.from({ length: 80 }, (_, i): [number, number] => [20 + (i % 5), 255]);
    const lit = Array.from({ length: 20 }, (_, i): [number, number] => [200 + (i % 5), 255]);
    const out = cellLevels(pixels([...shadow, ...lit]), 100, 1);
    expect(Math.max(...Array.from({ length: 80 }, (_, i) => level(out, i)))).toBeLessThan(100);
    expect(Math.min(...Array.from({ length: 20 }, (_, i) => level(out, 80 + i)))).toBeGreaterThan(150);
  });

  it("sets a cell darker than its surroundings apart from the same tone among darker cells", () => {
    const row = (around: number): [number, number][] =>
      Array.from({ length: 9 }, (_, i): [number, number] => [i === 4 ? 128 : around, 255]);
    const out = cellLevels(pixels([...row(220), ...row(40)]), 18, 1);
    expect(level(out, 4)).toBeLessThan(level(out, 13));
  });

  it("draws a flat patch as one level", () => {
    const out = cellLevels(
      pixels([
        [90, 255],
        [90, 255],
        [90, 255],
      ]),
      3,
      1,
    );
    expect(new Set([level(out, 0), level(out, 1), level(out, 2)]).size).toBe(1);
  });
});

describe("placePortrait", () => {
  it("fits the box height, centred across", () => {
    expect(placePortrait(800, 1000, 600, 500)).toEqual({ x: 100, y: 0, w: 400, h: 500 });
  });

  it("keeps the same framing in a wide box, leaving the sides empty", () => {
    const narrow = placePortrait(800, 1000, 300, 500);
    const wide = placePortrait(800, 1000, 900, 500);
    expect(wide.h).toBe(narrow.h);
    expect(wide.w).toBe(narrow.w);
  });

  it("zooms from the top, so the head stays on the top edge and the bottom overflows", () => {
    expect(placePortrait(800, 1000, 400, 500, 1.2)).toEqual({ x: -40, y: 0, w: 480, h: 600 });
  });

  it("cuts a fraction of the top off when cropped", () => {
    expect(placePortrait(800, 1000, 400, 500, 1.2, 0.25)).toEqual({ x: -40, y: -150, w: 480, h: 600 });
  });
});

describe("portrait sizing", () => {
  it("sets about 80 columns, never under 5px", () => {
    expect(cellSize(800)).toBe(10);
    expect(cellSize(200)).toBe(5);
  });

  it("pushes over a quarter of the width", () => {
    expect(pushRadius(400)).toBe(100);
  });

  it("ramps glyphs from empty to dense", () => {
    expect(GLYPHS[0]).toBe(" ");
    expect(GLYPHS.at(-1)).toBe("@");
  });
});

describe("stepField", () => {
  const COLS = 11;
  const CELL = 10;
  const push = (over: Partial<Push> = {}): Push => ({
    x: 55,
    y: 55,
    dx: 0,
    dy: 0,
    strength: 1,
    radius: 40,
    ...over,
  });
  const at = (field: Float32Array, col: number, row: number) => [
    field[(row * COLS + col) * 2],
    field[(row * COLS + col) * 2 + 1],
  ];
  const settle = (field: Float32Array, p: Push, seconds: number) => {
    let max = 0;
    for (let t = 0; t < seconds * 60; t++) max = stepField(field, COLS, CELL, p, 1 / 60);
    return max;
  };

  it("pushes cells away from the cursor", () => {
    const field = new Float32Array(COLS * COLS * 2);
    settle(field, push(), 2);
    const [rx] = at(field, 7, 5);
    const [lx] = at(field, 3, 5);
    const [, uy] = at(field, 5, 7);
    expect(rx).toBeGreaterThan(1);
    expect(lx).toBeLessThan(-1);
    expect(uy).toBeGreaterThan(1);
  });

  it("leaves cells far from the cursor where they are", () => {
    const field = new Float32Array(COLS * COLS * 2);
    settle(field, push({ x: 5, y: 5 }), 2);
    const [x, y] = at(field, 10, 10);
    expect(Math.hypot(x, y)).toBeLessThan(0.1);
  });

  it("drags cells along with the cursor's movement", () => {
    const field = new Float32Array(COLS * COLS * 2);
    stepField(field, COLS, CELL, push({ dx: 20 }), 1 / 60);
    const [x] = at(field, 5, 5);
    expect(x).toBeGreaterThan(4);
  });

  it("eases every cell back to rest once the cursor leaves", () => {
    const field = new Float32Array(COLS * COLS * 2);
    settle(field, push(), 2);
    const afterQuarter = settle(field, push({ strength: 0 }), 0.25);
    expect(afterQuarter).toBeGreaterThan(0.5);
    expect(settle(field, push({ strength: 0 }), 3)).toBeLessThan(0.05);
  });

  it("settles at the same pace whatever the frame rate", () => {
    const a = new Float32Array(COLS * COLS * 2);
    const b = new Float32Array(COLS * COLS * 2);
    for (let t = 0; t < 30; t++) stepField(a, COLS, CELL, push(), 1 / 60);
    for (let t = 0; t < 60; t++) stepField(b, COLS, CELL, push(), 1 / 120);
    expect(at(a, 7, 5)[0]).toBeCloseTo(at(b, 7, 5)[0], 1);
  });
});
