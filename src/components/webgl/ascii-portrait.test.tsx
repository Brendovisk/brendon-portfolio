import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AsciiPortrait } from "./ascii-portrait";

const SRC = { src: "/portrait.png", width: 900, height: 1600 };

function renderPortrait() {
  return render(<AsciiPortrait src={SRC} alt="Brendon Franco in profile" sizes="30vw" />);
}

describe("AsciiPortrait", () => {
  afterEach(() => vi.restoreAllMocks());

  it("keeps the photo in the page as an image with its alt text", () => {
    renderPortrait();
    expect(screen.getByRole("img", { name: "Brendon Franco in profile" })).toBeInTheDocument();
  });

  it("draws the type on a canvas hidden from assistive tech", () => {
    const { container } = renderPortrait();
    expect(container.querySelector("canvas")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the photo as is when WebGL is unavailable", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { container } = renderPortrait();
    expect(container.querySelector("figure")).not.toHaveAttribute("data-ready");
    expect(screen.getByRole("img")).toHaveClass("group-data-ready:opacity-0");
  });

  it("waits for a lazy photo to load before decoding it, as Firefox rejects decoding one early", async () => {
    const context = new Proxy(
      {},
      {
        get: (_, key) =>
          key === "getImageData"
            ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : () => ({}),
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(900);
    const decode = vi.fn(() => Promise.resolve());
    Object.defineProperty(HTMLImageElement.prototype, "decode", { configurable: true, value: decode });
    try {
      const { container } = renderPortrait();
      const figure = container.querySelector("figure")!;
      await act(async () => {});
      expect(decode).not.toHaveBeenCalled();
      expect(figure).not.toHaveAttribute("data-ready");
      fireEvent.load(screen.getByRole("img"));
      await act(async () => {});
      expect(decode).toHaveBeenCalled();
      expect(figure).toHaveAttribute("data-ready");
    } finally {
      Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
    }
  });

  it("cleans up on unmount", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { container, unmount } = renderPortrait();
    const figure = container.querySelector("figure")!;
    unmount();
    expect(figure).not.toHaveAttribute("data-ready");
  });
});
