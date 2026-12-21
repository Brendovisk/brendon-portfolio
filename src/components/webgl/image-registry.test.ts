import { afterEach, describe, expect, it, vi } from "vitest";
import { imageRegistry } from "./image-registry";

afterEach(() => {
  imageRegistry.getSnapshot().forEach((entry) => imageRegistry.unregister(entry));
});

describe("imageRegistry", () => {
  it("registers images with a neutral pointer and no hover", () => {
    const el = document.createElement("img");
    const entry = imageRegistry.register(el, "/a.jpg");

    expect(imageRegistry.getSnapshot()).toEqual([entry]);
    expect(entry).toMatchObject({ el, src: "/a.jpg", hover: { value: 0 }, pointer: { x: 0.5, y: 0.5 } });
  });

  it("gives every entry a unique id", () => {
    const a = imageRegistry.register(document.createElement("img"), "/a.jpg");
    const b = imageRegistry.register(document.createElement("img"), "/a.jpg");
    expect(a.id).not.toBe(b.id);
  });

  it("returns a new snapshot on change so useSyncExternalStore re-renders", () => {
    const before = imageRegistry.getSnapshot();
    imageRegistry.register(document.createElement("img"), "/a.jpg");
    expect(imageRegistry.getSnapshot()).not.toBe(before);
  });

  it("notifies subscribers until they unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = imageRegistry.subscribe(listener);

    const entry = imageRegistry.register(document.createElement("img"), "/a.jpg");
    imageRegistry.unregister(entry);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    imageRegistry.register(document.createElement("img"), "/b.jpg");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("has an empty server snapshot", () => {
    imageRegistry.register(document.createElement("img"), "/a.jpg");
    expect(imageRegistry.getServerSnapshot()).toEqual([]);
  });
});
