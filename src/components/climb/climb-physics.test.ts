import Matter from "matter-js";
import { describe, expect, it } from "vitest";
import type { Box } from "./climb-math";
import { createClimb, SETTINGS } from "./climb-physics";

const FLOOR = 1000;

function climber(changes: Partial<typeof SETTINGS> = {}) {
  const settings = { ...SETTINGS, ...changes };
  const start = { x: 300, y: FLOOR - settings.potRadius - 1 };
  const climb = createClimb([], start, 800, FLOOR, settings);
  return { climb, start };
}

const run = (climb: ReturnType<typeof createClimb>, steps: number, aim: { x: number; y: number }) => {
  let highest = Infinity;
  for (let i = 0; i < steps; i++) {
    climb.setAim(aim);
    climb.step();
    highest = Math.min(highest, climb.pot.position.y);
  }
  return highest;
};

describe("createClimb", () => {
  it("rests on the floor with the hammer held up", () => {
    const { climb, start } = climber();
    run(climb, 120, { x: 0, y: -100 });
    expect(climb.pot.position.y).toBeCloseTo(start.y, -1);
    climb.dispose();
  });

  it("lifts the pot when the hammer pushes into the ground", () => {
    const { climb, start } = climber();
    const highest = run(climb, 90, { x: 0, y: 200 });
    expect(start.y - highest).toBeGreaterThan(100);
    climb.dispose();
  });

  it("can't lift the pot when the hammer is too weak to beat gravity", () => {
    const { climb, start } = climber({ strength: 0.5 });
    const highest = run(climb, 90, { x: 0, y: 200 });
    expect(start.y - highest).toBeLessThan(5);
    climb.dispose();
  });

  it("holds the aim within reach", () => {
    const { climb } = climber({ reach: 150 });
    expect(climb.setAim({ x: 0, y: -400 })).toEqual({ x: 0, y: -150 });
    expect(climb.setAim({ x: 0, y: -5 })).toEqual({ x: 0, y: -SETTINGS.reachMin });
  });

  it("weighs the head against the pot", () => {
    const { climb } = climber({ headWeight: 0.5 });
    expect(climb.head.mass / climb.pot.mass).toBeCloseTo(0.5);
  });

  it("puts the climber back at rest on reset", () => {
    const { climb, start } = climber();
    run(climb, 30, { x: 0, y: 200 });
    climb.reset(start);
    expect(climb.pot.position).toEqual(start);
    expect(climb.pot.velocity).toEqual({ x: 0, y: 0 });
  });

  it("holds the pot on a gentle slope and lets it slide down a steep one", () => {
    const slid = (degrees: number) => {
      const a = (degrees * Math.PI) / 180;
      const slope: Box = { left: 0, top: 500, right: 1600, bottom: 540, angle: a };
      const settings = { ...SETTINGS, potHold: 30 };
      const gap = 20 + settings.potRadius + 1;
      const climb = createClimb(
        [slope],
        { x: 800 + Math.sin(a) * gap, y: 520 - Math.cos(a) * gap },
        1600,
        FLOOR,
        settings,
      );
      run(climb, 20, { x: 0, y: -100 });
      const x = climb.pot.position.x;
      run(climb, 120, { x: 0, y: -100 });
      const distance = Math.abs(climb.pot.position.x - x);
      climb.dispose();
      return distance;
    };
    expect(slid(10)).toBeLessThan(3);
    expect(slid(45)).toBeGreaterThan(50);
  });

  it("lands on a thin line after a long fall instead of dropping through it", () => {
    const settings = { ...SETTINGS };
    const line: Box = { left: 0, top: 3000, right: 800, bottom: 3004 };
    const climb = createClimb([line], { x: 400, y: 50 }, 800, 4000, settings);
    run(climb, 400, { x: 0, y: -100 });
    expect(climb.pot.position.y).toBeLessThan(3000);
    climb.dispose();
  });

  it("stops a fast swing at a thin line instead of passing the hammer through it", () => {
    const settings = { ...SETTINGS, strength: 20, spring: 1, damping: 0.2 };
    const wall: Box = { left: 360, top: 0, right: 364, bottom: FLOOR };
    const start = { x: 300, y: FLOOR - settings.potRadius - 1 };
    const climb = createClimb([wall], start, 800, FLOOR, settings);
    let crossed = false;
    for (let i = 0; i < 120; i++) {
      climb.setAim(i % 40 < 20 ? { x: 180, y: -40 } : { x: -60, y: -150 });
      climb.step();
      if (climb.head.position.x > 364) crossed = true;
    }
    expect(crossed).toBe(false);
    climb.dispose();
  });

  it("lifts the pot up through a thin line and then stands on it", () => {
    const settings = { ...SETTINGS };
    const start = { x: 300, y: FLOOR - settings.potRadius - 1 };
    const line: Box = { left: 0, top: FLOOR - 120, right: 800, bottom: FLOOR - 114, oneWay: true };
    const climb = createClimb([line], start, 800, FLOOR, settings);
    run(climb, 90, { x: 0, y: 200 });
    run(climb, 120, { x: 60, y: -60 });
    expect(climb.pot.position.y).toBeCloseTo(line.top - settings.potRadius, -1);
    climb.dispose();
  });

  it("keeps the hammer on top of a thin line it's pushed down into", () => {
    const settings = { ...SETTINGS };
    const line: Box = { left: 0, top: 700, right: 800, bottom: 706, oneWay: true };
    const start = { x: 300, y: line.top - settings.potRadius - 1 };
    const climb = createClimb([line], start, 800, FLOOR, settings);
    let lowest = 0;
    for (let i = 0; i < 90; i++) {
      climb.setAim({ x: 120, y: 160 });
      climb.step();
      lowest = Math.max(lowest, climb.head.position.y);
    }
    expect(lowest).toBeLessThan(line.top);
    climb.dispose();
  });

  it("keeps a planted head where it is when the hammer drags it sideways, pressing only lightly", () => {
    const { climb } = climber();
    run(climb, 60, { x: 120, y: 60 });
    const planted = { ...climb.head.position };
    run(climb, 40, { x: 60, y: 60 });
    expect(Math.abs(climb.head.position.x - planted.x)).toBeLessThan(2);
    expect(climb.head.position.y).toBeCloseTo(planted.y, 0);
    climb.dispose();
  });

  it("drags a hammer lying on the floor along when the pot is thrown away from it, instead of stopping dead", () => {
    const { climb } = climber();
    const aim = { x: 195, y: 36 };
    run(climb, 40, aim);
    const from = climb.pot.position.x;
    Matter.Body.setVelocity(climb.pot, { x: -25, y: -2 });
    run(climb, 30, aim);
    expect(from - climb.pot.position.x).toBeGreaterThan(150);
    climb.dispose();
  });

  it("hangs from a small hold through a wiggle of the mouse, and pulls up from it", () => {
    const settings = { ...SETTINGS };
    const hold: Box = { left: 280, right: 320, top: 600, bottom: 616 };
    const climb = createClimb([hold], { x: 300, y: 788 }, 800, 2000, settings);
    climb.setAim({ x: 0, y: -240 });
    climb.reset({ x: 300, y: 788 });
    run(climb, 60, { x: 0, y: -240 });
    const hooked = { ...climb.head.position };
    for (let i = 0; i < 240; i++) {
      climb.setAim({ x: 30 * Math.sin(i / 6), y: -240 });
      climb.step();
    }
    expect(Math.hypot(climb.head.position.x - hooked.x, climb.head.position.y - hooked.y)).toBeLessThan(2);
    const hanging = climb.pot.position.y;
    run(climb, 60, { x: 0, y: -60 });
    expect(hanging - climb.pot.position.y).toBeGreaterThan(100);
    climb.dispose();
  });

  it("catches a fast fall on a hooked hammer like a rigid handle, not a bungee", () => {
    const settings = { ...SETTINGS };
    const ledge = { left: 360, right: 460, top: 300, bottom: 320 };
    const climb = createClimb([ledge], { x: 300, y: 400 }, 800, FLOOR, settings);
    const aim = { x: 80, y: -100 };
    climb.setAim(aim);
    climb.reset({ x: 300, y: 390 });
    run(climb, 30, aim);
    Matter.Body.setVelocity(climb.pot, { x: 0, y: 40 });
    let farthest = 0;
    let fastestUp = 0;
    for (let i = 0; i < 90; i++) {
      climb.setAim(aim);
      climb.step();
      const { pot, head } = climb;
      farthest = Math.max(farthest, Math.hypot(head.position.x - pot.position.x, head.position.y - pot.position.y));
      fastestUp = Math.min(fastestUp, pot.velocity.y);
    }
    expect(farthest).toBeLessThanOrEqual(SETTINGS.reach + 0.5);
    expect(fastestUp).toBeGreaterThan(-8);
    climb.dispose();
  });

  it("pulls itself onto a hold as small and as high as the game adds", () => {
    const settings = { ...SETTINGS };
    const r = settings.potRadius;
    const start = { x: 300, y: FLOOR - r - 1 };
    const hold: Box = { left: 370, top: FLOOR - 130, right: 410, bottom: FLOOR - 124, oneWay: true };
    const climb = createClimb([hold], start, 800, FLOOR, settings);
    // Push off, reach up past the hold, hook it, then haul the pot up after the hammer.
    for (const aim of [
      { x: -15, y: 31 },
      { x: 154, y: -218 },
      { x: 80, y: -202 },
      { x: 33, y: 44 },
    ])
      run(climb, 18, aim);
    run(climb, 120, { x: 0, y: -80 });
    expect(climb.pot.position.y).toBeCloseTo(hold.top - r, -1);
    climb.dispose();
  });
});
