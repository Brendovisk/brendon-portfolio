import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { media } from "@/test/media";
import { SpotlightReveal, spotRadius } from "./spotlight-reveal";

function renderSpot() {
  const view = render(
    <SpotlightReveal className="grid p-4" revealClassName="bg-ink" reveal={<p>Seen through the lens</p>}>
      <p>On the page</p>
    </SpotlightReveal>,
  );
  const lens = view.container.querySelector<HTMLElement>("[data-lens]")!;
  return { ...view, lens, root: lens.parentElement! };
}

function enter(root: HTMLElement, x = 40, y = 30) {
  fireEvent.pointerEnter(root, { pointerType: "mouse", clientX: x, clientY: y });
}

describe("spotRadius", () => {
  it("is a tenth of the width, between 80 and 170px", () => {
    expect(spotRadius(1200)).toBe(120);
    expect(spotRadius(300)).toBe(80);
    expect(spotRadius(4000)).toBe(170);
  });
});

describe("SpotlightReveal", () => {
  it("renders the content and keeps the lens copy away from assistive tech and the pointer", () => {
    const { lens } = renderSpot();
    expect(screen.getByText("On the page")).toBeInTheDocument();
    expect(lens).toHaveTextContent("Seen through the lens");
    expect(lens).toHaveAttribute("aria-hidden", "true");
    expect(lens).toHaveAttribute("inert");
    expect(lens).toHaveClass("pointer-events-none", "absolute", "inset-0");
  });

  it("lays the lens out like the content, in its own colours", () => {
    const { lens, root } = renderSpot();
    expect(root).toHaveClass("relative", "grid", "p-4");
    expect(lens).toHaveClass("grid", "p-4", "bg-ink");
  });

  it("starts closed and opens where the mouse comes in", () => {
    const { lens, root } = renderSpot();
    expect(lens.style.getPropertyValue("--x")).toBe("");
    enter(root, 40, 30);
    expect(lens.style.getPropertyValue("--x")).toBe("40px");
    expect(lens.style.getPropertyValue("--y")).toBe("30px");
  });

  it("opens where a finger lands", () => {
    const { lens, root } = renderSpot();
    fireEvent.pointerDown(root, { pointerType: "touch", clientX: 12, clientY: 18 });
    expect(lens.style.getPropertyValue("--x")).toBe("12px");
    expect(lens.style.getPropertyValue("--y")).toBe("18px");
  });

  it("stays closed with reduced motion", () => {
    media.reducedMotion = true;
    const { lens, root } = renderSpot();
    enter(root);
    fireEvent.pointerDown(root, { pointerType: "touch", clientX: 12, clientY: 18 });
    expect(lens.style.getPropertyValue("--x")).toBe("");
  });

  it("stops following the pointer on unmount", () => {
    const { lens, root, unmount } = renderSpot();
    enter(root);
    unmount();
    expect(lens.style.getPropertyValue("--x")).toBe("");
    enter(root);
    expect(lens.style.getPropertyValue("--x")).toBe("");
  });
});
