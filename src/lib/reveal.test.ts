import { afterEach, describe, expect, it, vi } from "vitest";
import { markCovered, markRevealed, whenRevealed } from "./reveal";

afterEach(() => markCovered());

describe("reveal", () => {
  it("waits for the page to be uncovered", () => {
    const callback = vi.fn();
    whenRevealed(callback);
    expect(callback).not.toHaveBeenCalled();

    markRevealed();
    expect(callback).toHaveBeenCalledTimes(1);

    markRevealed();
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("runs at once when the page is already uncovered", () => {
    markRevealed();
    const callback = vi.fn();
    whenRevealed(callback);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("waits again after the page is covered for a transition", () => {
    markRevealed();
    markCovered();
    const callback = vi.fn();
    whenRevealed(callback);
    expect(callback).not.toHaveBeenCalled();
  });

  it("can be unsubscribed", () => {
    const callback = vi.fn();
    const stop = whenRevealed(callback);
    stop();
    markRevealed();
    expect(callback).not.toHaveBeenCalled();
  });
});
