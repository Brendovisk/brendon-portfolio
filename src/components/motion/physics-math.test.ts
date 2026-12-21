import { describe, expect, it } from "vitest";
import { gravityFromOrientation, poseChanged, shakeKick, windowKick } from "./physics-math";

const frame = (x = 0, y = 0, width = 1000, height = 800) => ({
  x,
  y,
  width,
  height,
});

describe("gravityFromOrientation", () => {
  it("points straight down when the phone stands upright", () => {
    const g = gravityFromOrientation(90, 0);
    expect(g.x).toBeCloseTo(0);
    expect(g.y).toBeCloseTo(1);
  });

  it("leans toward the side the phone is tilted to", () => {
    const g = gravityFromOrientation(60, 30);
    expect(g.x).toBeCloseTo(0.25);
    expect(g.y).toBeCloseTo(Math.sqrt(3) / 2);
    expect(gravityFromOrientation(60, -30).x).toBeCloseTo(-0.25);
  });

  it("rotates onto the screen axes in landscape", () => {
    const g = gravityFromOrientation(90, 0, 90);
    expect(g.x).toBeCloseTo(1);
    expect(g.y).toBeCloseTo(0);
  });

  it("keeps a small downward pull when the phone lies flat", () => {
    expect(gravityFromOrientation(0, 0)).toEqual({ x: 0, y: 0.2 });
    const g = gravityFromOrientation(5, 0);
    expect(Math.hypot(g.x, g.y)).toBeCloseTo(0.2);
  });
});

describe("windowKick", () => {
  it("returns nothing when the window is still", () => {
    expect(windowKick(frame(), frame())).toBeNull();
  });

  it("makes the type lag behind a moving window", () => {
    const k = windowKick(frame(0, 0), frame(10, -10))!;
    expect(k.x).toBeCloseTo(-3.5);
    expect(k.y).toBeCloseTo(3.5);
  });

  it("flicks the type toward a dragged right edge, and up", () => {
    const k = windowKick(frame(), frame(0, 0, 1020))!;
    expect(k.x).toBeCloseTo(7);
    expect(k.y).toBeCloseTo(-3.5);
  });

  it("treats a dragged left edge as a flick toward it, not a window move", () => {
    const k = windowKick(frame(100), frame(80, 0, 1020))!;
    expect(k.x).toBeCloseTo(-7);
  });

  it("caps the kick", () => {
    const k = windowKick(frame(), frame(0, 0, 3000))!;
    expect(k.x).toBe(24);
    expect(k.y).toBe(-24);
  });
});

describe("shakeKick", () => {
  it("ignores hand tremor", () => {
    expect(shakeKick(1, 1)).toBeNull();
  });

  it("throws the type against the direction of the shake", () => {
    const k = shakeKick(10, 0)!;
    expect(k.x).toBeCloseTo(-8);
    expect(k.y).toBeCloseTo(0);
  });
});

describe("poseChanged", () => {
  const at = { x: 10, y: 20, angle: 0.5 };
  it("ignores the sub-pixel jitter of a resting body", () => {
    expect(poseChanged(at, { x: 10.02, y: 19.98, angle: 0.5002 })).toBe(false);
  });
  it("notices real movement and turning", () => {
    expect(poseChanged(at, { ...at, x: 10.2 })).toBe(true);
    expect(poseChanged(at, { ...at, angle: 0.51 })).toBe(true);
  });
  it("always draws a body that was never drawn", () => {
    expect(poseChanged({ x: NaN, y: NaN, angle: NaN }, at)).toBe(true);
  });
});
