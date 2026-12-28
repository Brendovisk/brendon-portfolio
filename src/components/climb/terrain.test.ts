import { afterEach, describe, expect, it, vi } from "vitest";
import { readTerrain } from "./terrain";

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, right: left + width, bottom: top + height, width, height, x: left, y: top }) as DOMRect;

function ruledSection(ledge: boolean) {
  const section = document.createElement("section");
  section.style.borderTop = "10px solid";
  if (ledge) section.setAttribute("data-climb-ledge", "");
  section.getBoundingClientRect = () => rect(20, 500, 1400, 300);
  document.body.append(section);
  return section;
}

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("readTerrain", () => {
  it("reads a thick border as a wall", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    ruledSection(false);
    expect(readTerrain()).toEqual([{ left: 20, top: 500, right: 1420, bottom: 510 }]);
  });

  it("reads the borders of a data-climb-ledge element as ledges, solid only from above", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    ruledSection(true);
    expect(readTerrain()).toEqual([{ left: 20, top: 500, right: 1420, bottom: 510, oneWay: true }]);
  });
});
