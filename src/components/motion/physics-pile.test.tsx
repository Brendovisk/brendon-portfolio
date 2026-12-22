import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { media } from "@/test/media";
import { mockElementRects } from "@/test/rects";
import { PhysicsPile } from "./physics-pile";

const ITEMS = ["Next.js", "TypeScript", "GSAP"];

const translateY = (el: HTMLElement) => Number(/translate3d\([^,]+,\s*([-\d.]+)px/.exec(el.style.transform)?.[1]);

describe("PhysicsPile", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects(120, 40);
  });
  afterEach(() => rects.mockRestore());

  it("renders the items as a labelled list", () => {
    render(<PhysicsPile items={ITEMS} label="Stack" />);

    const list = screen.getByRole("list", { name: "Stack" });
    expect(within(list).getAllByRole("listitem").map((li) => li.textContent)).toEqual(ITEMS);
  });

  it("parks the items above the container until it scrolls into view", () => {
    render(<PhysicsPile items={ITEMS} label="Stack" />);

    screen.getAllByRole("listitem").forEach((li) => expect(translateY(li)).toBeLessThan(0));
  });

  it("shows the items laid out normally with reduced motion", () => {
    media.reducedMotion = true;
    render(<PhysicsPile items={ITEMS} label="Stack" />);

    screen.getAllByRole("listitem").forEach((li) => expect(li.style.transform).toBe(""));
  });

  it("clears transforms on unmount", () => {
    const { unmount } = render(<PhysicsPile items={ITEMS} label="Stack" />);
    const items = screen.getAllByRole("listitem");
    unmount();
    items.forEach((li) => expect(li.style.transform).toBe(""));
  });
});

describe("PhysicsPile className", () => {
  it("lets the className prop override the base classes", () => {
    const { container } = render(<PhysicsPile items={["GSAP"]} label="Stack" className="overflow-visible" />);
    const root = container.firstElementChild!;
    expect(root).toHaveClass("relative", "overflow-visible");
    expect(root).not.toHaveClass("overflow-hidden");
  });
});

describe("PhysicsPile items", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects(120, 40);
  });
  afterEach(() => rects.mockRestore());

  it("lets itemClassName override the default pill styling", () => {
    render(<PhysicsPile items={ITEMS} label="Stack" itemClassName="rounded-none bg-metal" />);
    screen.getAllByRole("listitem").forEach((li) => {
      expect(li).toHaveClass("rounded-none", "bg-metal");
      expect(li).not.toHaveClass("rounded-full");
    });
  });

  it("drops box-shaped items from above too", () => {
    render(<PhysicsPile items={ITEMS} label="Stack" shape="box" />);
    screen.getAllByRole("listitem").forEach((li) => expect(translateY(li)).toBeLessThan(0));
  });
});

describe("PhysicsPile hoop", () => {
  it("has no hoop unless asked", () => {
    const { container } = render(<PhysicsPile items={ITEMS} label="Stack" />);
    expect(container.querySelector("[data-hoop-rim]")).toBeNull();
    expect(container.querySelector("[aria-live]")).toBeNull();
  });

  it("hangs a decorative hoop, hidden under reduced motion", () => {
    const { container } = render(<PhysicsPile items={ITEMS} label="Stack" hoop hoopClassName="text-5xl" />);
    const hoop = container.querySelector("[data-hoop-rim]")!.parentElement!;
    expect(hoop).toHaveAttribute("aria-hidden", "true");
    expect(hoop).toHaveClass("motion-reduce:hidden", "text-5xl");
    expect(hoop).not.toHaveClass("text-2xl");
  });

  it("announces the score politely and starts silent", () => {
    const { container } = render(<PhysicsPile items={ITEMS} label="Stack" hoop />);
    const live = container.querySelector("[aria-live]")!;
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toBeEmptyDOMElement();
  });

  it("keeps the items in the list with a hoop", () => {
    render(<PhysicsPile items={ITEMS} label="Stack" hoop />);
    expect(within(screen.getByRole("list", { name: "Stack" })).getAllByRole("listitem")).toHaveLength(3);
  });
});
