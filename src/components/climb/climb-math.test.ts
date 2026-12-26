import { describe, expect, it } from "vitest";
import {
  above,
  borderBoxes,
  cameraTarget,
  keepTouch,
  ENTRANCE,
  entrance,
  inkBand,
  limitReach,
  clampReach,
  climbed,
  contactFriction,
  formatTime,
  intersect,
  isBackdrop,
  mergeLines,
  restingSpot,
  rotationOf,
  startColumns,
  summit,
  sweep,
  thicken,
} from "./climb-math";

describe("clampReach", () => {
  it("keeps the direction and holds the length between min and max", () => {
    expect(clampReach({ x: 300, y: 400 }, 40, 100)).toEqual({ x: 60, y: 80 });
    expect(clampReach({ x: 3, y: 4 }, 40, 100)).toEqual({ x: 24, y: 32 });
    expect(clampReach({ x: 30, y: 40 }, 40, 100)).toEqual({ x: 30, y: 40 });
  });

  it("points straight up when there is no direction", () => {
    expect(clampReach({ x: 0, y: 0 }, 40, 100)).toEqual({ x: 0, y: -40 });
  });
});

describe("mergeLines", () => {
  it("joins pieces of one line that touch or nearly touch", () => {
    const merged = mergeLines([
      { left: 0, top: 0, right: 50, bottom: 20 },
      { left: 54, top: 2, right: 90, bottom: 20 },
    ]);
    expect(merged).toEqual([{ left: 0, top: 0, right: 90, bottom: 20 }]);
  });

  it("keeps lines apart when they're far apart or on different rows", () => {
    const boxes = [
      { left: 0, top: 0, right: 50, bottom: 20 },
      { left: 100, top: 0, right: 150, bottom: 20 },
      { left: 0, top: 30, right: 50, bottom: 50 },
    ];
    expect(mergeLines(boxes)).toHaveLength(3);
  });

  it("keeps a headline apart from the smaller type beside it", () => {
    const boxes = [
      { left: 0, top: 0, right: 500, bottom: 200 },
      { left: 504, top: 20, right: 800, bottom: 60 },
    ];
    expect(mergeLines(boxes)).toHaveLength(2);
  });

  it("doesn't change the boxes it's given", () => {
    const box = { left: 0, top: 0, right: 50, bottom: 20 };
    mergeLines([box, { left: 50, top: 0, right: 80, bottom: 20 }]);
    expect(box.right).toBe(50);
  });
});

describe("borderBoxes", () => {
  const box = { left: 0, top: 0, right: 100, bottom: 50 };

  it("turns each thick side into a box of its own", () => {
    expect(borderBoxes(box, { top: 0, right: 10, bottom: 10, left: 1 })).toEqual([
      { left: 0, top: 40, right: 100, bottom: 50 },
      { left: 90, top: 0, right: 100, bottom: 50 },
    ]);
  });

  it("ignores hairlines", () => {
    expect(borderBoxes(box, { top: 1, right: 2, bottom: 1, left: 2 })).toEqual([]);
  });
});

describe("cameraTarget", () => {
  it("puts the pot at the given height on screen", () => {
    expect(cameraTarget(1000, 800, 5000)).toBe(560);
    expect(cameraTarget(1000, 800, 5000, 0.5)).toBe(600);
  });

  it("stays within the page", () => {
    expect(cameraTarget(100, 800, 5000)).toBe(0);
    expect(cameraTarget(4990, 800, 5000)).toBe(4200);
  });
});

describe("climbed", () => {
  it("runs from 0 at the start to 1 at the goal", () => {
    expect(climbed(1000, 0, 1000)).toBe(0);
    expect(climbed(1000, 0, 250)).toBe(0.75);
    expect(climbed(1000, 0, -50)).toBe(1);
    expect(climbed(1000, 0, 1200)).toBe(0);
  });

  it("counts as climbed when the start is the goal", () => {
    expect(climbed(10, 10, 10)).toBe(1);
  });
});

describe("formatTime", () => {
  it("shows minutes and padded seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(65_900)).toBe("1:05");
    expect(formatTime(3_600_000)).toBe("60:00");
  });
});

describe("rotationOf", () => {
  it("reads the angle from a 2D or 3D matrix", () => {
    expect(rotationOf("matrix(0, 1, -1, 0, 10, 20)")).toBeCloseTo(Math.PI / 2);
    expect(rotationOf("matrix3d(0.7071, 0.7071, 0, 0, -0.7071, 0.7071, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)")).toBeCloseTo(
      Math.PI / 4,
    );
  });

  it("is 0 for no transform or one it can't read", () => {
    expect(rotationOf("none")).toBe(0);
    expect(rotationOf("matrix(a, b)")).toBe(0);
  });
});

describe("restingSpot", () => {
  it("stands on the page's bottom when it's free", () => {
    expect(restingSpot([], [100], 20, 500)).toEqual({ x: 100, y: 479 });
  });

  it("climbs onto the first free ledge when the bottom is taken", () => {
    const terrain = [
      { left: 0, top: 480, right: 200, bottom: 500 },
      { left: 50, top: 300, right: 150, bottom: 320 },
    ];
    expect(restingSpot(terrain, [100], 20, 500)).toEqual({ x: 100, y: 459 });
  });

  it("skips a ledge with no room for the pot", () => {
    const terrain = [
      { left: 0, top: 480, right: 200, bottom: 500 },
      { left: 0, top: 440, right: 200, bottom: 450 },
    ];
    expect(restingSpot(terrain, [100], 20, 500)).toEqual({ x: 100, y: 419 });
  });

  it("won't start boxed in under a ceiling when headroom is asked for", () => {
    const ceiling = { left: 0, top: 440, right: 200, bottom: 450 };
    expect(restingSpot([ceiling], [100], 20, 500)).toEqual({ x: 100, y: 479 });
    expect(restingSpot([ceiling], [100], 20, 500, 80)).toEqual({ x: 100, y: 419 });
  });

  it("doesn't start on a slanted box", () => {
    const block = { left: 0, top: 480, right: 200, bottom: 500 };
    const slant = { left: 0, top: 300, right: 200, bottom: 310, angle: 0.3 };
    expect(restingSpot([block, slant], [100], 20, 500, 200)).toBeNull();
    expect(restingSpot([block, { ...slant, angle: 0 }], [100], 20, 500, 200)).toEqual({ x: 100, y: 279 });
  });

  it("keeps the lowest spot of all the columns", () => {
    const ceiling = { left: 0, top: 440, right: 200, bottom: 450 };
    expect(restingSpot([ceiling], [100, 260], 20, 500, 80)).toEqual({ x: 260, y: 479 });
  });
});

it("finds nothing when every spot is taken", () => {
  expect(restingSpot([{ left: 0, top: 0, right: 200, bottom: 500 }], [100], 20, 500)).toBeNull();
});

describe("startColumns", () => {
  it("runs from the middle outwards, clear of the sides", () => {
    expect(startColumns(0, 200, 30, 40)).toEqual([100, 60, 140]);
    expect(startColumns(100, 300, 30, 40)).toEqual([200, 160, 240]);
  });
});

describe("summit", () => {
  it("is the top of the highest ledge wide enough to stand on", () => {
    const terrain = [
      { left: 0, top: 50, right: 5, bottom: 400 },
      { left: 0, top: 120, right: 300, bottom: 160 },
      { left: 0, top: 600, right: 300, bottom: 640 },
    ];
    expect(summit(terrain, 40)).toBe(120);
  });

  it("ignores slanted boxes and never goes above the page", () => {
    const terrain = [
      { left: 0, top: 50, right: 300, bottom: 80, angle: 0.5 },
      { left: 0, top: -40, right: 300, bottom: 10 },
    ];
    expect(summit(terrain, 40)).toBe(0);
    expect(summit(terrain.slice(0, 1), 40)).toBe(0);
  });

  it("is the top of the page with no ledges", () => {
    expect(summit([], 40)).toBe(0);
  });
});

describe("intersect", () => {
  it("is the overlap of two boxes", () => {
    expect(
      intersect({ left: 0, top: 0, right: 100, bottom: 50 }, { left: 50, top: 20, right: 200, bottom: 40 }),
    ).toEqual({ left: 50, top: 20, right: 100, bottom: 40 });
  });

  it("is null when they only touch or don't meet", () => {
    expect(
      intersect({ left: 0, top: 0, right: 10, bottom: 10 }, { left: 10, top: 0, right: 20, bottom: 10 }),
    ).toBeNull();
  });
});

describe("isBackdrop", () => {
  const section = { left: 0, top: 0, right: 1200, bottom: 800 };
  const label = { left: 0, top: 0, right: 160, bottom: 60 };

  it("treats a big filled box with content as a background", () => {
    expect(isBackdrop(section, true)).toBe(true);
  });

  it("keeps small labels and empty panels solid", () => {
    expect(isBackdrop(label, true)).toBe(false);
    expect(isBackdrop(section, false)).toBe(false);
  });
});

describe("limitReach", () => {
  const still = { x: 0, y: 0 };

  it("leaves bodies within reach alone", () => {
    const a = { position: { x: 0, y: 0 }, velocity: { x: 0, y: 5 }, give: 1 };
    const b = { position: { x: 0, y: -150 }, velocity: still, give: 1 };
    expect(limitReach(a, b, 200)).toBeNull();
  });

  it("pulls a falling body back to reach of a held one and stops it parting, with no bounce", () => {
    const pot = { position: { x: 0, y: 260 }, velocity: { x: 3, y: 30 }, give: 1 };
    const head = { position: { x: 0, y: 0 }, velocity: still, give: 0 };
    const [nextPot, nextHead] = limitReach(pot, head, 200)!;
    expect(nextPot.position).toEqual({ x: 0, y: 200 });
    expect(nextPot.velocity.x).toBe(3);
    expect(nextPot.velocity.y).toBeCloseTo(0);
    expect(nextHead).toEqual(head);
  });

  it("shares the gap by give, so the lighter body moves more", () => {
    const a = { position: { x: 0, y: 0 }, velocity: { x: -4, y: 0 }, give: 1 };
    const b = { position: { x: 230, y: 0 }, velocity: { x: 8, y: 0 }, give: 2 };
    const [nextA, nextB] = limitReach(a, b, 200)!;
    expect(nextA.position.x).toBeCloseTo(10);
    expect(nextB.position.x).toBeCloseTo(210);
    expect(nextB.velocity.x - nextA.velocity.x).toBeCloseTo(0);
  });

  it("lets bodies that are already closing keep their speed", () => {
    const a = { position: { x: 0, y: 0 }, velocity: { x: 5, y: 0 }, give: 1 };
    const b = { position: { x: 210, y: 0 }, velocity: still, give: 0 };
    expect(limitReach(a, b, 200)![0].velocity).toEqual({ x: 5, y: 0 });
  });
});

describe("inkBand", () => {
  const line = { left: 0, top: 100, right: 300, bottom: 220 };

  it("cuts a line box down to its letters, about the baseline", () => {
    // Font 96 up, 24 down fills the 120 px box: baseline at 196. Capitals reach 70 up and nothing down.
    expect(inkBand(line, { ascent: 96, descent: 24 }, { ascent: 70, descent: 0 })).toEqual({
      ...line,
      top: 126,
      bottom: 196,
    });
  });

  it("finds the baseline when the line box is taller than the font", () => {
    expect(inkBand(line, { ascent: 80, descent: 20 }, { ascent: 60, descent: 10 })).toEqual({
      ...line,
      top: 130,
      bottom: 200,
    });
  });

  it("never grows a line, and keeps it whole when there's no ink", () => {
    expect(inkBand(line, { ascent: 96, descent: 24 }, { ascent: 200, descent: 200 })).toEqual(line);
    expect(inkBand(line, { ascent: 96, descent: 24 }, { ascent: 0, descent: 0 })).toEqual(line);
  });
});

describe("thicken", () => {
  it("widens a hairline's short side about its centre", () => {
    expect(thicken({ left: 10, top: 50, right: 30, bottom: 51 }, 6)).toEqual({
      left: 10,
      top: 47.5,
      right: 30,
      bottom: 53.5,
    });
    expect(thicken({ left: 50, top: 10, right: 51, bottom: 30 }, 6)).toEqual({
      left: 47.5,
      top: 10,
      right: 53.5,
      bottom: 30,
    });
  });

  it("leaves boxes that are thick enough alone", () => {
    const box = { left: 0, top: 0, right: 20, bottom: 8 };
    expect(thicken(box, 6)).toBe(box);
  });
});

describe("contactFriction", () => {
  const up = { x: 0, y: -1 };
  const still = { x: 0, y: 0 };

  it("holds a body still while the sideways push is within its grip", () => {
    const { force, stick } = contactFriction({ x: 0.5, y: 1 }, still, up, 1, 1, 0.3, 1);
    expect(stick).toBe(true);
    expect(force.x).toBeCloseTo(-0.5);
    expect(force.y).toBeCloseTo(0);
  });

  it("lets it slide past its grip, braked by the sliding friction", () => {
    const { force, stick } = contactFriction({ x: 2, y: 1 }, { x: 5, y: 0 }, up, 1, 1, 0.3, 1);
    expect(stick).toBe(false);
    expect(force.x).toBeCloseTo(-0.3);
  });

  it("never brakes past a stop: at most its slide and the push along it", () => {
    const { force } = contactFriction({ x: 2, y: 1 }, { x: 0.7, y: 0 }, up, 0.1, 1, 10, 1);
    expect(force.x).toBeCloseTo(-2.07);
  });

  it("brakes a slide against the push along it too, up to its sliding friction", () => {
    const { force, stick } = contactFriction({ x: 2, y: 1 }, { x: 0.7, y: 0 }, up, 0.1, 1, 1, 1);
    expect(force.x).toBeCloseTo(-1);
    expect(stick).toBe(false);
  });

  it("has no grip when nothing presses into the surface", () => {
    expect(contactFriction({ x: 1, y: -1 }, still, up, 1, 1, 1, 1)).toEqual({ force: { x: 0, y: 0 }, stick: false });
  });
});

describe("sweep", () => {
  const line = { left: 0, top: 100, right: 200, bottom: 104 };

  it("stops a move that would carry the centre through a thin line where it first touches it", () => {
    const hit = sweep({ x: 50, y: 60 }, { x: 50, y: 140 }, 10, line);
    expect(hit?.t).toBeCloseTo(0.375);
    expect(hit?.normal.x).toBeCloseTo(0);
    expect(hit?.normal.y).toBeCloseTo(-1);
  });

  it("leaves moves alone that only graze the line or miss it", () => {
    expect(sweep({ x: 50, y: 60 }, { x: 50, y: 95 }, 10, line)).toBeNull();
    expect(sweep({ x: 250, y: 60 }, { x: 250, y: 140 }, 10, line)).toBeNull();
  });

  it("pushes a body already touching the line back out on its own side", () => {
    const hit = sweep({ x: 50, y: 92 }, { x: 50, y: 130 }, 10, line);
    expect(hit?.t).toBe(0);
    expect(hit?.normal.y).toBeCloseTo(-1);
  });

  it("follows a tilted line", () => {
    const upright = { ...line, angle: Math.PI / 2 };
    const hit = sweep({ x: 60, y: 102 }, { x: 140, y: 102 }, 10, upright);
    expect(hit?.t).toBeCloseTo(0.35);
    expect(hit?.normal.x).toBeCloseTo(-1);
    expect(hit?.normal.y).toBeCloseTo(0);
  });
});

describe("above", () => {
  const line = { left: 0, top: 100, right: 50, bottom: 106, oneWay: true };

  it("holds up a circle resting on a line's top, not one that has sunk into it or is below it", () => {
    expect(above({ x: 10, y: 90 }, 10, line)).toBe(true);
    expect(above({ x: 10, y: 98 }, 10, line)).toBe(false);
    expect(above({ x: 10, y: 120 }, 10, line)).toBe(false);
  });
});

describe("entrance", () => {
  const from = { x: 400, y: -60 };
  const to = { x: 300, y: 900 };
  const { drop, shake, pause, rise } = ENTRANCE;

  it("drops the jar from the top, gathering speed, with the figure inside it", () => {
    expect(entrance(0, from, to, 100)).toMatchObject({ pot: from, sink: 100, done: false });
    const early = entrance(drop / 4, from, to, 100).pot.y - from.y;
    const late = entrance(drop, from, to, 100).pot.y - entrance((drop * 3) / 4, from, to, 100).pot.y;
    expect(late).toBeGreaterThan(early * 3);
    expect(entrance(drop, from, to, 100).pot).toEqual(to);
  });

  it("squashes the jar as it lands and rocks it back still", () => {
    const landing = entrance(drop + 10, from, to, 100);
    expect(landing.squash).toBeLessThan(0.85);
    const tilts = Array.from({ length: 40 }, (_, i) => entrance(drop + (shake * i) / 40, from, to, 100).tilt);
    expect(Math.max(...tilts)).toBeGreaterThan(0.08);
    expect(Math.min(...tilts)).toBeLessThan(-0.08);
    expect(entrance(drop + shake + 1, from, to, 100)).toMatchObject({ tilt: 0, squash: 1, sink: 100 });
  });

  it("brings the figure up out of the jar, past the rim a touch, and then it's done", () => {
    const start = drop + shake + pause;
    const sinks = Array.from({ length: 21 }, (_, i) => entrance(start + (rise * i) / 20, from, to, 100).sink);
    expect(sinks[0]).toBeCloseTo(100);
    expect(sinks[10]).toBeLessThan(50);
    expect(Math.min(...sinks)).toBeLessThan(0);
    expect(entrance(start + rise, from, to, 100)).toEqual({ pot: to, tilt: 0, squash: 1, sink: 0, done: true });
  });
});

describe("keepTouch", () => {
  const up = { x: 0, y: -1 };
  const at = { x: 100, y: 200 };

  it("takes the contacts the engine found", () => {
    expect(keepTouch(null, [up], at)).toEqual({ normals: [up], at, missed: 0 });
  });

  it("keeps a lost contact for a few steps while the body is still against it", () => {
    let touch = keepTouch(null, [up], at);
    for (let i = 1; i <= 3; i++) {
      touch = keepTouch(touch, [], { x: 100 + i, y: 199.5 });
      expect(touch.normals).toEqual([up]);
    }
    expect(keepTouch(touch, [], { x: 104, y: 199.5 }).normals).toEqual([]);
  });

  it("lets it go at once when the body has left the surface", () => {
    const touch = keepTouch(null, [up], at);
    expect(keepTouch(touch, [], { x: 100, y: 197 }).normals).toEqual([]);
  });
});
