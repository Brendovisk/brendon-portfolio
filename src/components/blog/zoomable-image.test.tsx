import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { media } from "@/test/media";
import { clampView, MAX_ZOOM, overlay, pinchView, ZoomableImage } from "./zoomable-image";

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

describe("pinchView", () => {
  const box = { left: 100, top: 50, width: 400, height: 300 };
  const from = { scale: 1, x: 0, y: 0 };

  it("keeps the point between the fingers under them as it scales", () => {
    const view = pinchView(from, { x: 300, y: 200 }, { x: 300, y: 200 }, 2, box);
    expect(view.scale).toBe(2);
    expect(box.left + view.x + view.scale * (300 - box.left)).toBe(300);
    expect(box.top + view.y + view.scale * (200 - box.top)).toBe(200);
  });

  it("follows the fingers as they move, and never zooms out past full view or in past the limit", () => {
    expect(pinchView(from, { x: 300, y: 200 }, { x: 340, y: 230 }, 1, box)).toEqual({ scale: 1, x: 40, y: 30 });
    expect(pinchView(from, { x: 300, y: 200 }, { x: 300, y: 200 }, 0.3, box).scale).toBe(1);
    expect(pinchView(from, { x: 300, y: 200 }, { x: 300, y: 200 }, 20, box).scale).toBe(MAX_ZOOM);
  });
});

describe("clampView", () => {
  const screenSize = { width: 600, height: 400 };
  const box = { left: 100, top: 50, width: 400, height: 300 };

  it("leaves no gap at an edge once the image is wider than the screen", () => {
    expect(clampView({ scale: 2, x: 50, y: 0 }, box, screenSize).x).toBe(-100);
    expect(clampView({ scale: 2, x: -900, y: 0 }, box, screenSize).x).toBe(600 - 100 - 800);
  });

  it("keeps an image smaller than the screen fully on it", () => {
    expect(clampView({ scale: 1, x: -150, y: 80 }, box, screenSize)).toEqual({ scale: 1, x: -100, y: 50 });
    expect(clampView({ scale: 1, x: 20, y: -10 }, box, screenSize)).toEqual({ scale: 1, x: 20, y: -10 });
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

  it("zooms only the image under two fingers, pans it with one, and keeps every touch from the page", () => {
    media.reducedMotion = true;
    const { unmount } = renderImage();
    fireEvent.click(screen.getByRole("button", { name: /Expand image/ }));
    const dialog = screen.getByRole("dialog");
    const lens = dialog.querySelector("img")!.parentElement!;
    expect(dialog).toHaveAttribute("data-lenis-prevent-touch");
    expect(dialog).toHaveClass("touch-none");

    const touch = (type: string, ...points: [number, number][]) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(e, "touches", { value: points.map(([clientX, clientY]) => ({ clientX, clientY })) });
      dialog.dispatchEvent(e);
      return e.defaultPrevented;
    };
    const scale = () => Number(gsap.getProperty(lens, "scale"));

    touch("touchstart", [100, 100], [200, 100]);
    expect(touch("touchmove", [50, 100], [250, 100])).toBe(true);
    expect(scale()).toBe(2);
    touch("touchend", [250, 100]);
    expect(touch("touchmove", [260, 120])).toBe(true);
    touch("touchend");
    expect(scale()).toBe(2);

    fireEvent.click(dialog);
    expect(dialog).toHaveAttribute("open");

    const gesture = new Event("gesturestart", { cancelable: true });
    dialog.dispatchEvent(gesture);
    expect(gesture.defaultPrevented).toBe(true);
    unmount();
    expect(touch("touchmove", [0, 0])).toBe(false);
  });

  it("springs back to full view when a pinch ends barely zoomed", () => {
    media.reducedMotion = true;
    renderImage();
    fireEvent.click(screen.getByRole("button", { name: /Expand image/ }));
    const dialog = screen.getByRole("dialog");
    const lens = dialog.querySelector("img")!.parentElement!;
    const touch = (type: string, ...points: [number, number][]) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(e, "touches", { value: points.map(([clientX, clientY]) => ({ clientX, clientY })) });
      dialog.dispatchEvent(e);
    };
    touch("touchstart", [100, 100], [200, 100]);
    touch("touchmove", [98, 100], [202, 100]);
    expect(Number(gsap.getProperty(lens, "scale"))).toBeCloseTo(1.04);
    touch("touchend");
    expect(Number(gsap.getProperty(lens, "scale"))).toBe(1);
  });

  it("zooms with a trackpad pinch, which arrives as a wheel with ctrlKey", () => {
    renderImage();
    fireEvent.click(screen.getByRole("button", { name: /Expand image/ }));
    const dialog = screen.getByRole("dialog");
    const lens = dialog.querySelector("img")!.parentElement!;
    const wheel = (ctrlKey: boolean) => {
      const e = new WheelEvent("wheel", { deltaY: -50, ctrlKey, cancelable: true, clientX: 10, clientY: 10 });
      dialog.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(wheel(false)).toBe(false);
    expect(wheel(true)).toBe(true);
    expect(Number(gsap.getProperty(lens, "scale"))).toBeCloseTo(Math.exp(0.5));
  });

  it("leaves no tweens running after unmount", () => {
    const { unmount } = renderImage();
    fireEvent.click(screen.getByRole("button", { name: /Expand image/ }));
    const image = screen.getByRole("dialog").querySelector("img")!;
    unmount();
    expect(gsap.getTweensOf(image)).toHaveLength(0);
  });
});
