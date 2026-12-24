import { afterEach, describe, expect, it, vi } from "vitest";
import { portraitPreview, setPortraitPreview, subscribePortraitPreview } from "./portrait-preview";

afterEach(() => {
  setPortraitPreview(null);
  window.history.replaceState(null, "", "/");
});

describe("portrait preview", () => {
  it("is empty by default", () => {
    expect(portraitPreview()).toBeNull();
  });

  it("reads ?portrait= from the URL", () => {
    window.history.replaceState(null, "", "/?portrait=christmas");
    expect(portraitPreview()).toBe("christmas");
  });

  it("prefers a preview set from the console, and tells subscribers", () => {
    window.history.replaceState(null, "", "/?portrait=christmas");
    const listener = vi.fn();
    const unsubscribe = subscribePortraitPreview(listener);
    setPortraitPreview("default");
    expect(portraitPreview()).toBe("default");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    setPortraitPreview(null);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
