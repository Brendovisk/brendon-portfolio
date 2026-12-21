import { describe, expect, it } from "vitest";
import { coverScale, isInViewport, rectToPlane } from "./geometry";

const viewport = { width: 1000, height: 800 };

describe("rectToPlane", () => {
  it("maps a rect centered in the viewport to the origin", () => {
    expect(rectToPlane({ left: 400, top: 300, width: 200, height: 200 }, viewport)).toEqual({
      x: 0,
      y: 0,
      width: 200,
      height: 200,
    });
  });

  it("flips the y axis so DOM-down becomes GL-down", () => {
    const plane = rectToPlane({ left: 0, top: 0, width: 100, height: 100 }, viewport);
    expect(plane.x).toBe(-450);
    expect(plane.y).toBe(350);
  });
});

describe("coverScale", () => {
  it("crops the sides of an image wider than the plane", () => {
    expect(coverScale(100, 100, 200, 100)).toEqual([0.5, 1]);
  });

  it("crops the top and bottom of an image taller than the plane", () => {
    expect(coverScale(100, 100, 100, 200)).toEqual([1, 0.5]);
  });

  it("leaves matching aspect ratios untouched", () => {
    expect(coverScale(400, 500, 800, 1000)).toEqual([1, 1]);
  });

  it("falls back to no scaling while sizes are unknown", () => {
    expect(coverScale(0, 100, 100, 100)).toEqual([1, 1]);
    expect(coverScale(100, 100, 0, 0)).toEqual([1, 1]);
  });
});

describe("isInViewport", () => {
  it("is true for a rect inside the viewport", () => {
    expect(isInViewport({ left: 10, top: 10, width: 50, height: 50 }, viewport)).toBe(true);
  });

  it("is false for a rect fully above the viewport", () => {
    expect(isInViewport({ left: 10, top: -200, width: 50, height: 100 }, viewport)).toBe(false);
  });

  it("counts rects within the margin as visible", () => {
    expect(isInViewport({ left: 10, top: 850, width: 50, height: 50 }, viewport, 100)).toBe(true);
  });
});
