import { vi } from "vitest";

/** jsdom has no layout; give every element a real-looking box so physics bodies get a size. */
export function mockElementRects(width = 80, height = 100) {
  return vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const isContainer = this.childElementCount > 0 && !this.hasAttribute("data-body");
    const w = isContainer ? 1000 : width;
    const h = isContainer ? 800 : height;
    return { x: 0, y: 0, left: 0, top: 0, width: w, height: h, right: w, bottom: h, toJSON: () => ({}) };
  });
}
