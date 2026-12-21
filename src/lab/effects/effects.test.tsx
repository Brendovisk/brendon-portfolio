import { render, screen, within } from "@testing-library/react";
import { StrictMode, type ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { EFFECTS } from "@/lab/registry";
import { media } from "@/test/media";
import { mockElementRects } from "@/test/rects";

type Check = (container: HTMLElement) => void;

const a11y: Record<string, Check> = {
  "physics-type": () => expect(screen.getByLabelText("MOTION")).toBeInTheDocument(),
  "physics-pile": () => {
    expect(within(screen.getByRole("list", { name: "Stack" })).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Replay" })).toBeInTheDocument();
  },
  "magnetic-button": () => expect(screen.getByRole("link", { name: "Get in touch" })).toBeInTheDocument(),
  "image-trail": (container) =>
    container.querySelectorAll("img").forEach((img) => expect(img).toHaveAttribute("alt", "")),
  "spotlight-reveal": () => expect(screen.getAllByText(/Hard to/)).toHaveLength(2),
  "tilt-card": () => expect(screen.getByText("Brendon Franco")).toBeInTheDocument(),
  "text-scramble": (container) => expect(container.textContent).toMatch(/\w/),
  "split-reveal": () => expect(screen.getByRole("button", { name: "Replay" })).toBeInTheDocument(),
  "velocity-marquee": () => expect(screen.getAllByRole("marquee")).toHaveLength(2),
  "image-distortion": () => expect(screen.getByRole("img", { name: "Poster reading PROOF" })).toBeInTheDocument(),
  "ink-cursor": (container) => expect(container.querySelector("canvas")).toHaveAttribute("aria-hidden", "true"),
  "liquid-gradient": (container) => expect(container.querySelector("canvas")).toHaveAttribute("aria-hidden", "true"),
  "ascii-field": (container) => expect(container.querySelector("canvas")).toHaveAttribute("aria-hidden", "true"),
  "grid-distortion": () => expect(screen.getByRole("img", { name: "Poster reading GRID" })).toBeInTheDocument(),
  "counter-loader": () => {
    expect(screen.getByText("Page ready")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Replay" })).toBeInTheDocument();
  },
  "curtain-transition": () =>
    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page"),
};

const load = async (slug: string) => ((await import(`./${slug}.tsx`)) as { default: ComponentType }).default;

describe("lab effects", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects();
    // jsdom has no WebGL: every shader effect takes its no-context path and leaves its CSS fallback.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    rects.mockRestore();
    vi.restoreAllMocks();
  });

  it("covers every registered effect", () => {
    expect(Object.keys(a11y).sort()).toEqual(EFFECTS.map((effect) => effect.slug).sort());
  });

  it("parks the curtain one full height below the frame, in yPercent only", async () => {
    const Effect = await load("curtain-transition");
    const { container } = render(<Effect />);
    const curtain = [...container.querySelectorAll<HTMLElement>("[aria-hidden]")].find((el) =>
      el.querySelector("span span"),
    )!;

    // A pixel y on top of yPercent would leave the curtain off by a full height when it covers.
    expect(gsap.getProperty(curtain, "yPercent")).toBe(100);
    expect(gsap.getProperty(curtain, "y")).toBe(0);
  });

  it("keeps the spotlight's top layer styled and its window hidden through a StrictMode remount", async () => {
    const Effect = await load("spotlight-reveal");
    const { container } = render(
      <StrictMode>
        <Effect />
      </StrictMode>,
    );
    const lens = [...container.querySelectorAll<HTMLElement>("[aria-hidden]")].find((el) => el.style.borderRadius)!;
    const top = lens.firstElementChild as HTMLElement;
    expect(lens.style.visibility).toBe("hidden");
    expect(top.style.position).toBe("absolute");
    expect(top.style.background).not.toBe("");
  });

  describe.each(EFFECTS.map((effect) => effect.slug))("%s", (slug) => {
    it("renders accessible content", async () => {
      const Effect = await load(slug);
      const { container } = render(<Effect />);
      a11y[slug](container);
    });

    it("renders the same content with reduced motion", async () => {
      media.reducedMotion = true;
      const Effect = await load(slug);
      const { container } = render(<Effect />);
      a11y[slug](container);
    });

    it("releases its tweens and ticker callbacks on unmount", async () => {
      const add = vi.spyOn(gsap.ticker, "add");
      const remove = vi.spyOn(gsap.ticker, "remove");
      const Effect = await load(slug);
      const before = gsap.globalTimeline.getChildren().length;
      const { unmount } = render(<Effect />);

      unmount();

      expect(gsap.globalTimeline.getChildren().length).toBe(before);
      add.mock.calls.forEach(([callback]) => expect(remove).toHaveBeenCalledWith(callback));
    });
  });
});
