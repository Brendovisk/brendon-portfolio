import { describe, expect, it } from "vitest";
import type { Box } from "./climb-math";
import { findRoute, movesFor, planHolds } from "./climb-route";

const moves = movesFor({ reach: 200, potRadius: 34, headRadius: 12 });
const WIDTH = 800;
const HEIGHT = 1200;
const start = { x: 100, y: HEIGHT - 35 };
const step = (left: number, top: number): Box => ({ left, top, right: left + 200, bottom: top + 20 });

describe("findRoute", () => {
  it("climbs a staircase of ledges within a pull-up of each other", () => {
    const stairs = [step(250, 1050), step(500, 900), step(250, 750)];
    const route = findRoute(stairs, start, 600, WIDTH, HEIGHT, moves);
    expect(route.finishable).toBe(true);
  });

  it("stops below a ledge higher than the hammer can pull up to", () => {
    const route = findRoute([step(250, 900)], start, 600, WIDTH, HEIGHT, moves);
    expect(route.finishable).toBe(false);
    expect(route.highest.y).toBe(start.y);
  });

  it("finds a way past a ledge that has a hold under it", () => {
    const hold: Box = { left: 330, top: 1060, right: 360, bottom: 1066 };
    const ledges = [step(380, 900), step(250, 750)];
    expect(findRoute(ledges, start, 600, WIDTH, HEIGHT, moves).finishable).toBe(false);
    expect(findRoute([...ledges, hold], start, 600, WIDTH, HEIGHT, moves).finishable).toBe(true);
  });

  it("won't squeeze the pot through a gap narrower than itself", () => {
    const shelf = [
      { left: 0, top: 1050, right: 370, bottom: 1070 },
      { left: 410, top: 1050, right: WIDTH, bottom: 1070 },
    ];
    const below = { x: 100, y: HEIGHT - 35 };
    const route = findRoute(shelf, below, 0, WIDTH, HEIGHT, moves);
    expect(route.reached.every((ledge) => ledge.y > 1050)).toBe(true);
  });

  it("finishes when the hammer reaches the goal line straight up", () => {
    expect(findRoute([], start, HEIGHT - 200, WIDTH, HEIGHT, moves).finishable).toBe(true);
    expect(findRoute([], start, HEIGHT - 400, WIDTH, HEIGHT, moves).finishable).toBe(false);
  });

  it("lists where the pot can stand, starting with the start", () => {
    const route = findRoute([], start, 0, WIDTH, HEIGHT, moves);
    expect(route.reached).toHaveLength(1);
    expect(route.reached[0].y).toBe(start.y);
    expect(route.reached[0].from).toBeLessThanOrEqual(start.x);
    expect(route.reached[0].to).toBeGreaterThan(start.x);
  });

  it("passes up through thin lines, and stands on them", () => {
    const line = (top: number): Box => ({ left: 0, top, right: WIDTH, bottom: top + 6, oneWay: true });
    const route = findRoute([line(1050), line(900), line(750)], start, 600, WIDTH, HEIGHT, moves);
    expect(route.finishable).toBe(true);
    expect(route.reached.some((ledge) => Math.abs(ledge.y + moves.potRadius - 900) <= 8)).toBe(true);
  });
});

describe("planHolds", () => {
  it("adds nothing when the climb can already be finished", () => {
    const stairs = [step(250, 1050), step(500, 900), step(250, 750)];
    expect(planHolds(stairs, start, 600, WIDTH, HEIGHT, moves).holds).toEqual([]);
  });

  it("adds one-way holds, each within a move of the last, up an empty page", () => {
    const plan = planHolds([], start, 300, WIDTH, HEIGHT, moves);
    expect(plan.finishable).toBe(true);
    expect(plan.holds.length).toBeGreaterThan(2);
    expect(plan.holds.every((hold) => hold.oneWay && hold.bottom - hold.top <= 16)).toBe(true);
    const tops = [start.y + moves.potRadius, ...plan.holds.map((hold) => hold.top)];
    for (let i = 1; i < tops.length; i++) expect(tops[i - 1] - tops[i]).toBeLessThanOrEqual(moves.rise + 8);
    expect(findRoute(plan.holds, start, 300, WIDTH, HEIGHT, moves).finishable).toBe(true);
  });

  it("can't get past a wall the pot doesn't fit around", () => {
    const wall = { left: 0, top: 800, right: WIDTH, bottom: 820 };
    expect(planHolds([wall], start, 300, WIDTH, HEIGHT, moves).finishable).toBe(false);
  });

  it("finds nothing on a page too small for the pot", () => {
    expect(planHolds([], { x: 10, y: 10 }, 0, 20, 20, moves)).toMatchObject({ finishable: false, holds: [] });
  });

  it("keeps holds clear of everything on the page and its sides", () => {
    const wall = { left: 200, top: 0, right: 206, bottom: HEIGHT };
    const plan = planHolds([wall], start, 300, WIDTH, HEIGHT, moves);
    expect(plan.holds.length).toBeGreaterThan(0);
    for (const hold of plan.holds) {
      expect(hold.left).toBeGreaterThanOrEqual(20);
      expect(wall.left - hold.right).toBeGreaterThanOrEqual(20);
    }
  });
});
