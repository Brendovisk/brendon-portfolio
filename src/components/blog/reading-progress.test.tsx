import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { media } from "@/test/media";
import { ReadingProgress } from "./reading-progress";

function Post() {
  return (
    <article>
      <header>Title</header>
      <ReadingProgress />
      <p>Body</p>
    </article>
  );
}

const scrollTriggerOf = (spy: ReturnType<typeof vi.spyOn>) =>
  (spy.mock.calls[0][2] as { scrollTrigger: Record<string, unknown> }).scrollTrigger;

describe("ReadingProgress", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is a sticky rule, empty until read, hidden from assistive tech", () => {
    const { container } = render(<Post />);
    const rule = container.querySelector("[data-reading-progress]")!;
    expect(rule).toHaveAttribute("aria-hidden", "true");
    expect(rule).toHaveClass("sticky", "top-0");
    expect((rule.firstElementChild as HTMLElement).style.transform).toBe("scaleX(0)");
  });

  it("fills from when the rule reaches the top to when the article's end comes into view", () => {
    const fromTo = vi.spyOn(gsap, "fromTo");
    const { container } = render(<Post />);
    expect(fromTo).toHaveBeenCalledOnce();
    expect(fromTo.mock.calls[0][0]).toBe(container.querySelector("[data-reading-progress] > div"));
    expect(fromTo.mock.calls[0][1]).toEqual({ scaleX: 0 });
    expect(scrollTriggerOf(fromTo)).toMatchObject({
      trigger: container.querySelector("header"),
      start: "bottom top",
      endTrigger: container.querySelector("article"),
      end: "bottom bottom",
      scrub: 0.3,
    });
  });

  it("follows the scroll exactly when motion is reduced", () => {
    media.reducedMotion = true;
    const fromTo = vi.spyOn(gsap, "fromTo");
    render(<Post />);
    expect(scrollTriggerOf(fromTo).scrub).toBe(true);
  });

  it("does nothing outside an article", () => {
    const fromTo = vi.spyOn(gsap, "fromTo");
    render(<ReadingProgress />);
    expect(fromTo).not.toHaveBeenCalled();
  });

  it("removes its scroll trigger on unmount", () => {
    const before = ScrollTrigger.getAll().length;
    const { unmount } = render(<Post />);
    expect(ScrollTrigger.getAll().length).toBe(before + 1);
    unmount();
    expect(ScrollTrigger.getAll().length).toBe(before);
  });
});
