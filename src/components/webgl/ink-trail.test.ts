import { describe, expect, it, vi } from "vitest";

vi.mock("@react-three/fiber", () => ({ useFrame: vi.fn(), useThree: vi.fn() }));

const { INK_LIFETIME_MS, inkAlive } = await import("./ink-trail");

describe("inkAlive", () => {
  it("keeps drawing while the last stroke is still fading", () => {
    expect(inkAlive(0)).toBe(true);
    expect(inkAlive(INK_LIFETIME_MS - 1)).toBe(true);
  });

  it("stops once the ink has faded, and before the pointer ever moves", () => {
    expect(inkAlive(INK_LIFETIME_MS)).toBe(false);
    expect(inkAlive(Infinity)).toBe(false);
  });

  it("lasts long enough for the ink to fade below 1%", () => {
    expect(Math.pow(0.96, (INK_LIFETIME_MS / 1000) * 60)).toBeLessThan(0.01);
  });
});
