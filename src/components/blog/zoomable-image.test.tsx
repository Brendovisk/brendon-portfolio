import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { media } from "@/test/media";
import { overlay, ZoomableImage } from "./zoomable-image";

const src = { src: "/shot.webp", width: 1440, height: 900 };

beforeAll(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
  };
});

const renderImage = (labels?: { expand: string; close: string }) =>
  render(<ZoomableImage src={src} alt="The home page" sizes="100vw" labels={labels} />);

describe("overlay", () => {
  it("moves and scales an image from its own box onto another", () => {
    expect(overlay(new DOMRect(100, 200, 400, 250), new DOMRect(20, 50, 1200, 750))).toEqual({
      x: 80,
      y: 150,
      scaleX: 1 / 3,
      scaleY: 1 / 3,
    });
  });
});

describe("ZoomableImage", () => {
  it("shows the image as a button that says it expands, and opens a dialog named after it", () => {
    renderImage();
    const button = screen.getByRole("button", { name: "Expand image: The home page" });
    expect(button).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(button);
    const dialog = screen.getByRole("dialog", { name: "The home page" });
    expect(dialog).toHaveAttribute("open");
    expect(button).toHaveStyle({ visibility: "hidden" });
  });

  it("grows from the image on the page and shrinks back to it on close", () => {
    const fromTo = vi.spyOn(gsap, "fromTo");
    const to = vi.spyOn(gsap, "to");
    renderImage();
    fireEvent.click(screen.getByRole("button", { name: /Expand image/ }));
    expect(fromTo).toHaveBeenCalledWith(
      expect.any(HTMLImageElement),
      expect.objectContaining({ transformOrigin: "0 0", scaleX: expect.any(Number) }),
      expect.objectContaining({ x: 0, y: 0, scaleX: 1, scaleY: 1 }),
    );
    fireEvent.click(screen.getByRole("dialog"));
    const shrink = to.mock.calls.find(([, vars]) => "onComplete" in vars)!;
    expect(shrink[1]).toMatchObject({ x: expect.any(Number), scaleX: expect.any(Number) });
    (shrink[1].onComplete as () => void)();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: /Expand image/ })).not.toHaveStyle({ visibility: "hidden" });
    vi.restoreAllMocks();
  });

  it("stays open when the enlarged image itself is clicked", () => {
    media.reducedMotion = true;
    renderImage();
    fireEvent.click(screen.getByRole("button", { name: /Expand image/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(dialog.querySelector("img")!);
    expect(dialog).toHaveAttribute("open");
  });

  it("opens and closes at once when motion is reduced, by a click outside, Escape or the close button", () => {
    media.reducedMotion = true;
    const fromTo = vi.spyOn(gsap, "fromTo");
    renderImage({ expand: "Ampliar imagem", close: "Fechar" });
    const button = screen.getByRole("button", { name: "Ampliar imagem: The home page" });

    fireEvent.click(button);
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(button);
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(button);
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fromTo).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("lets two fingers pinch the open image but stops one from scrolling the page behind", () => {
    const { unmount } = renderImage();
    const dialog = document.querySelector("dialog")!;
    expect(dialog).toHaveAttribute("data-lenis-prevent-touch");
    const move = (fingers: number) => {
      const e = new Event("touchmove", { bubbles: true, cancelable: true });
      Object.defineProperty(e, "touches", { value: { length: fingers } });
      dialog.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(move(1)).toBe(true);
    expect(move(2)).toBe(false);
    unmount();
    expect(move(1)).toBe(false);
  });

  it("leaves no tweens running after unmount", () => {
    const { unmount } = renderImage();
    fireEvent.click(screen.getByRole("button", { name: /Expand image/ }));
    const image = screen.getByRole("dialog").querySelector("img")!;
    unmount();
    expect(gsap.getTweensOf(image)).toHaveLength(0);
  });
});
