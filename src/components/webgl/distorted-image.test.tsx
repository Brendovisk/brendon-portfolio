import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { media } from "@/test/media";
import { DistortedImage } from "./distorted-image";
import { imageRegistry } from "./image-registry";

const renderImage = () =>
  render(<DistortedImage src="/lab/project-01.svg" alt="Project one" width={1200} height={1500} />);

afterEach(() => {
  imageRegistry.getSnapshot().forEach((entry) => imageRegistry.unregister(entry));
});

describe("DistortedImage", () => {
  it("renders a real, accessible image", () => {
    renderImage();
    const img = screen.getByRole("img", { name: "Project one" });
    expect(img).toHaveAttribute("src", "/lab/project-01.svg");
    expect(img).toHaveAttribute("width", "1200");
  });

  it("registers with the WebGL stage", () => {
    renderImage();
    const [entry] = imageRegistry.getSnapshot();
    expect(entry.el).toBe(screen.getByRole("img"));
    expect(entry.src).toBe("/lab/project-01.svg");
  });

  it("tracks the pointer in UV space with y pointing up", () => {
    renderImage();
    const img = screen.getByRole("img");
    vi.spyOn(img, "getBoundingClientRect").mockReturnValue({
      left: 100, top: 100, width: 200, height: 400, x: 100, y: 100, right: 300, bottom: 500, toJSON: () => ({}),
    });

    fireEvent.pointerMove(img, { clientX: 150, clientY: 200 });

    expect(imageRegistry.getSnapshot()[0].pointer).toEqual({ x: 0.25, y: 0.75 });
  });

  it("unregisters and restores the image on unmount", () => {
    const { unmount } = renderImage();
    const img = screen.getByRole("img");
    img.style.opacity = "0";

    unmount();

    expect(imageRegistry.getSnapshot()).toHaveLength(0);
    expect(img.style.opacity).toBe("");
  });

  it("stays a plain image with reduced motion", () => {
    media.reducedMotion = true;
    renderImage();
    expect(imageRegistry.getSnapshot()).toHaveLength(0);
  });
});
