import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { gsap } from "@/lib/gsap";
import { media } from "@/test/media";
import { mockElementRects } from "@/test/rects";
import { PhysicsLetters } from "./physics-letters";

const letters = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>("[data-body]"));

describe("PhysicsLetters", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects();
  });
  afterEach(() => rects.mockRestore());

  it("exposes the full text to assistive tech and hides the split letters", () => {
    const { container } = render(<PhysicsLetters text="HI YOU" />);

    expect(screen.getByLabelText("HI YOU")).toBeInTheDocument();
    const spans = letters(container);
    expect(spans).toHaveLength(6);
    spans.forEach((span) => expect(span).toHaveAttribute("aria-hidden", "true"));
  });

  it("keeps spaces visible as non-breaking spaces", () => {
    const { container } = render(<PhysicsLetters text="A B" />);
    expect(letters(container)[1].textContent).toBe("\u00a0");
  });

  it("drives each letter with a physics transform", () => {
    const { container } = render(<PhysicsLetters text="AB" />);
    gsap.ticker.tick();

    letters(container).forEach((span) => {
      expect(span.style.transform).toMatch(/^translate3d\(.+\) rotate\(.+rad\)$/);
    });
  });

  it("clears transforms on unmount", () => {
    const { container, unmount } = render(<PhysicsLetters text="AB" />);
    const spans = letters(container);
    unmount();
    spans.forEach((span) => expect(span.style.transform).toBe(""));
  });

  it("leaves letters in place with reduced motion", () => {
    media.reducedMotion = true;
    const { container } = render(<PhysicsLetters text="AB" />);
    gsap.ticker.tick();

    letters(container).forEach((span) => expect(span.style.transform).toBe(""));
  });
});

describe("PhysicsLetters className", () => {
  it("lets the className prop override the base classes", () => {
    const { container } = render(<PhysicsLetters text="A" className="overflow-visible text-2xl" />);
    const root = container.firstElementChild!;
    expect(root).toHaveClass("relative", "select-none", "overflow-visible", "text-2xl");
    expect(root).not.toHaveClass("overflow-hidden");
  });
});
