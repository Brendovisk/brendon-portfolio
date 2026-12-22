import { describe, expect, it } from "vitest";
import { gravityFromOrientation, hoopStep, lob, poseChanged, shakeKick, windowKick, type Shot } from "./physics-math";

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

describe("hoopStep", () => {
  const rim = { left: 100, right: 200, y: 50 };
  const fresh = (): Shot => ({ armed: false, touched: false });
  const run = (shot: Shot, ...xy: number[]) => {
    let sum = 0;
    for (let i = 2; i < xy.length; i += 2) {
      sum += hoopStep(shot, { x: xy[i - 2], y: xy[i - 1] }, { x: xy[i], y: xy[i + 1] }, rim);
    }
    return sum;
  };

  it("scores 3 for a clean drop that came from outside the opening", () => {
    expect(run(fresh(), 40, 10, 60, 10, 150, 20, 150, 60)).toBe(3);
  });

  it("scores 2 when the shot touched the rim first", () => {
    const shot = fresh();
    run(shot, 40, 10, 60, 10, 150, 20);
    shot.touched = true;
    expect(run(shot, 150, 20, 150, 60)).toBe(2);
  });

  it("doesn't score a body pushed up through the hoop and falling back", () => {
    expect(run(fresh(), 150, 90, 150, 20, 150, 10, 150, 60)).toBe(0);
  });

  it("doesn't score a drop beside the hoop", () => {
    expect(run(fresh(), 40, 10, 60, 10, 60, 60)).toBe(0);
  });

  it("scores each pass only once", () => {
    const shot = fresh();
    expect(run(shot, 40, 10, 60, 10, 150, 20, 150, 60)).toBe(3);
    expect(run(shot, 150, 60, 150, 49, 150, 60)).toBe(0);
  });

  it("re-arms after the body leaves the opening above the rim", () => {
    expect(run(fresh(), 40, 10, 60, 10, 150, 20, 150, 60, 250, 60, 250, 10, 260, 5, 150, 10, 150, 60)).toBe(6);
  });
});

describe("lob", () => {
  const fly = (from: { x: number; y: number }, v: { x: number; y: number }, g: number, y: number) => {
    let p = { ...from };
    let vel = { ...v };
    for (let i = 0; i < 1000; i++) {
      const next = { x: p.x + vel.x, y: p.y + vel.y };
      vel = { x: vel.x, y: vel.y + g };
      if (vel.y > 0 && next.y >= y) return next;
      p = next;
    }
    return p;
  };

  it("throws upward and peaks the given height above the higher point", () => {
    const v = lob({ x: 0, y: 300 }, { x: 400, y: 100 }, 0.5, 50);
    expect(v.y).toBeLessThan(0);
    expect(v.y ** 2 / (2 * 0.5)).toBeCloseTo(250);
  });

  it("lands near the target", () => {
    const from = { x: 0, y: 300 };
    const to = { x: 400, y: 100 };
    const land = fly(from, lob(from, to, 0.5, 50), 0.5, to.y);
    expect(Math.abs(land.x - to.x)).toBeLessThan(20);
  });

  it("throws left at a target to the left", () => {
    expect(lob({ x: 400, y: 300 }, { x: 0, y: 100 }, 0.5, 50).x).toBeLessThan(0);
  });
});
