import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { gsap } from "@/lib/gsap";
import { media } from "@/test/media";
import { lensTransforms, MAX_SCALE, SpotlightReveal, spotRadius } from "./spotlight-reveal";

function renderSpot() {
  const view = render(
    <SpotlightReveal className="grid p-4" revealClassName="bg-ink" reveal={<p>Seen through the lens</p>}>
      <p>On the page</p>
    </SpotlightReveal>,
  );
  const lens = view.container.querySelector<HTMLElement>("[data-lens]")!;
  return { ...view, lens, content: lens.firstElementChild as HTMLElement, root: lens.parentElement! };
}

function enter(root: HTMLElement, x = 40, y = 30) {
  fireEvent.pointerEnter(root, { pointerType: "mouse", clientX: x, clientY: y });
}

function parse(transform: string) {
  const [tx, ty, s] = transform.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
  return { tx, ty, s };
}

/** Where content point (qx, qy) lands: through the content transform (origin top left), then the window's (origin at its centre). */
function project(qx: number, qy: number, t: ReturnType<typeof lensTransforms>, max: number) {
  const c = parse(t.content);
  const w = parse(t.window);
  const px = c.tx + c.s * qx;
  const py = c.ty + c.s * qy;
  return [w.tx + max + w.s * (px - max), w.ty + max + w.s * (py - max)];
}

function finishTweens() {
  gsap.globalTimeline.totalTime(gsap.globalTimeline.totalTime() + 5);
}

describe("spotRadius", () => {
  it("is a tenth of the width, between 80 and 170px", () => {
    expect(spotRadius(1200)).toBe(120);
    expect(spotRadius(300)).toBe(80);
    expect(spotRadius(4000)).toBe(170);
  });
});

describe("lensTransforms", () => {
  it("centres the window on the spot at the lens's size", () => {
    expect(lensTransforms(500, 300, 100, 200).window).toBe("translate(300px, 100px) scale(0.5)");
  });

  it("keeps the content exactly in place under the window", () => {
    for (const [x, y, r] of [
      [500, 300, 100],
      [20, 700, 37],
      [900, 10, 260],
    ]) {
      const t = lensTransforms(x, y, r, 260);
      for (const [qx, qy] of [
        [0, 0],
        [123, 456],
        [640, 80],
      ]) {
        const [sx, sy] = project(qx, qy, t, 260);
        expect(sx).toBeCloseTo(qx, 6);
        expect(sy).toBeCloseTo(qy, 6);
      }
    }
  });
});

describe("SpotlightReveal", () => {
  it("renders the content and keeps the lens copy away from assistive tech and the pointer", () => {
    const { lens } = renderSpot();
    expect(screen.getByText("On the page")).toBeInTheDocument();
    expect(lens).toHaveTextContent("Seen through the lens");
    expect(lens).toHaveAttribute("aria-hidden", "true");
    expect(lens).toHaveAttribute("inert");
    expect(lens).toHaveClass("pointer-events-none", "rounded-full", "overflow-hidden");
  });

  it("lays the lens content out like the content, in its own colours", () => {
    const { content, root } = renderSpot();
    expect(root).toHaveClass("relative", "grid", "p-4");
    expect(content).toHaveClass("grid", "p-4", "bg-ink");
  });

  it("starts closed and opens where the mouse comes in", () => {
    const { lens, root } = renderSpot();
    expect(lens).toHaveClass("invisible");
    expect(lens.style.transform).toBe("");
    enter(root, 40, 30);
    finishTweens();
    const max = spotRadius(0) * MAX_SCALE;
    expect(lens.style.visibility).toBe("visible");
    const want = parse(lensTransforms(40, 30, spotRadius(0), max).window);
    const got = parse(lens.style.transform);
    expect(got.tx).toBeCloseTo(want.tx);
    expect(got.ty).toBeCloseTo(want.ty);
    expect(got.s).toBeCloseTo(want.s);
  });

  it("closes when the mouse leaves", () => {
    const { lens, root } = renderSpot();
    enter(root);
    finishTweens();
    fireEvent.pointerLeave(root, { pointerType: "mouse" });
    finishTweens();
    expect(lens.style.visibility).toBe("hidden");
  });

  it("opens where a finger presses, after a short hold", () => {
    const { root, lens } = renderSpot();
    fireEvent.pointerDown(root, { pointerType: "touch", clientX: 12, clientY: 18 });
    expect(lens.style.visibility).toBe("");
    finishTweens();
    finishTweens();
    expect(lens.style.visibility).toBe("visible");
    expect(parse(lens.style.transform).tx).toBeCloseTo(12 - spotRadius(0) * MAX_SCALE);
  });

  it("stays closed when a touch turns into a scroll before the hold ends", () => {
    const { root, lens } = renderSpot();
    fireEvent.pointerDown(root, { pointerType: "touch", clientX: 12, clientY: 18 });
    fireEvent.pointerCancel(window, { pointerType: "touch" });
    finishTweens();
    expect(lens.style.visibility).not.toBe("visible");
  });

  it("stays closed with reduced motion", () => {
    media.reducedMotion = true;
    const { lens, root } = renderSpot();
    enter(root);
    fireEvent.pointerDown(root, { pointerType: "touch", clientX: 12, clientY: 18 });
    expect(lens.style.cssText).toBe("");
  });

  it("stops following the pointer on unmount", () => {
    const { lens, content, root, unmount } = renderSpot();
    enter(root);
    unmount();
    expect(lens.style.cssText).toBe("");
    expect(content.style.cssText).toBe("");
    enter(root);
    expect(lens.style.cssText).toBe("");
  });
});
