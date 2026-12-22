import { afterEach, describe, expect, it, vi } from "vitest";
import { gravityFactor, registerPile, setGravityFactor, shakePiles } from "./physics-controls";

describe("physics controls", () => {
  afterEach(() => setGravityFactor(1));

  it("keeps the gravity factor between -3 and 3", () => {
    expect(gravityFactor()).toBe(1);
    expect(setGravityFactor(-1)).toBe(-1);
    expect(setGravityFactor(10)).toBe(3);
    expect(setGravityFactor(-10)).toBe(-3);
    expect(gravityFactor()).toBe(-3);
  });

  it("throws every registered pile upward until it is removed", () => {
    const kick = vi.fn();
    const remove = registerPile({ kick });
    expect(shakePiles(() => 0.5)).toBe(1);
    expect(kick).toHaveBeenCalledWith({ x: 0, y: -16 });

    remove();
    expect(shakePiles()).toBe(0);
    expect(kick).toHaveBeenCalledTimes(1);
  });
});
