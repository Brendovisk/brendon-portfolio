import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { installMatchMedia, resetMedia } from "./media";

installMatchMedia();

class MockObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

globalThis.IntersectionObserver ??= MockObserver as unknown as typeof IntersectionObserver;
globalThis.ResizeObserver ??= MockObserver as unknown as typeof ResizeObserver;

afterEach(() => {
  cleanup();
  resetMedia();
});
