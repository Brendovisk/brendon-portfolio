import { render, screen } from "@testing-library/react";
import Matter from "matter-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { markCovered, markRevealed } from "@/lib/reveal";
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

describe("PhysicsLetters letters", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects();
  });
  afterEach(() => rects.mockRestore());

  it("merges letterClassName into every letter, overriding the cursor", () => {
    const { container } = render(<PhysicsLetters text="AB" letterClassName="cursor-pointer bg-metal" />);
    letters(container).forEach((span) => {
      expect(span).toHaveClass("inline-block", "bg-metal", "cursor-pointer");
      expect(span).not.toHaveClass("cursor-grab");
    });
  });

  it("simulates solid blocks with shape box", () => {
    const { container } = render(<PhysicsLetters text="AB" shape="box" />);
    gsap.ticker.tick();
    letters(container).forEach((span) => expect(span.style.transform).toMatch(/^translate3d/));
  });
});

describe("PhysicsLetters loose letter", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects();
  });
  afterEach(() => rects.mockRestore());

  it("marks only the loose letter with data-loose", () => {
    const { container } = render(<PhysicsLetters text="ABC" loose={1} />);
    expect(letters(container).map((span) => span.hasAttribute("data-loose"))).toEqual([false, true, false]);
  });

  it("marks no letter without a loose index", () => {
    const { container } = render(<PhysicsLetters text="ABC" />);
    letters(container).forEach((span) => expect(span).not.toHaveAttribute("data-loose"));
  });
});

describe("PhysicsLetters window and device motion", () => {
  let rects: ReturnType<typeof mockElementRects>;
  const width = window.innerWidth;
  beforeEach(() => {
    rects = mockElementRects();
  });
  afterEach(() => {
    rects.mockRestore();
    vi.restoreAllMocks();
    Object.defineProperty(window, "innerWidth", {
      value: width,
      configurable: true,
    });
  });

  const growWindow = (by: number) =>
    Object.defineProperty(window, "innerWidth", {
      value: window.innerWidth + by,
      configurable: true,
    });

  it("kicks the letters when the window is resized, with shake on", () => {
    const setVelocity = vi.spyOn(Matter.Body, "setVelocity");
    render(<PhysicsLetters text="AB" shake />);
    gsap.ticker.tick();
    setVelocity.mockClear();

    growWindow(100);
    gsap.ticker.tick();

    expect(setVelocity).toHaveBeenCalledTimes(2);
    expect(setVelocity.mock.calls[0][1].x).toBeGreaterThan(0);
  });

  it("ignores the window without shake", () => {
    const setVelocity = vi.spyOn(Matter.Body, "setVelocity");
    render(<PhysicsLetters text="AB" />);
    gsap.ticker.tick();
    setVelocity.mockClear();

    growWindow(100);
    gsap.ticker.tick();

    expect(setVelocity).not.toHaveBeenCalled();
  });

  it("follows the device tilt with tilt on, and stops listening on unmount", () => {
    const create = vi.spyOn(Matter.Engine, "create");
    const { unmount } = render(<PhysicsLetters text="AB" tilt />);
    const engine = create.mock.results[0].value as Matter.Engine;

    window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta: 60, gamma: 30 }));
    expect(engine.gravity.x).toBeCloseTo(0.25 * 1.2 * 2);
    expect(engine.gravity.y).toBeCloseTo((Math.sqrt(3) / 2) * 1.2);

    unmount();
    window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta: 90, gamma: 0 }));
    expect(engine.gravity.x).toBeCloseTo(0.25 * 1.2 * 2);
  });

  it("resizes bodies when fluid type changes size", () => {
    let size = 80;
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(() => size);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => size);
    const scale = vi.spyOn(Matter.Body, "scale");
    render(<PhysicsLetters text="A" />);

    size = 120;
    window.dispatchEvent(new Event("resize"));

    expect(scale).toHaveBeenCalledWith(expect.anything(), 1.5, 1.5);
  });
});

describe("PhysicsLetters sensor permission", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects();
  });
  afterEach(() => {
    rects.mockRestore();
    vi.unstubAllGlobals();
  });

  it("asks for motion sensors when a tap ends, once it gets an answer", async () => {
    media.finePointer = false;
    const requestPermission = vi.fn(() => Promise.resolve("granted"));
    const motionPermission = vi.fn(() => Promise.resolve("granted"));
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission });
    vi.stubGlobal("DeviceMotionEvent", { requestPermission: motionPermission });
    const { container } = render(<PhysicsLetters text="AB" tilt />);
    const stick = container.firstElementChild!;

    stick.dispatchEvent(Object.assign(new Event("pointerdown"), { pointerType: "touch", clientX: 5, clientY: 5 }));
    expect(requestPermission).not.toHaveBeenCalled();

    stick.dispatchEvent(new Event("touchend"));
    await vi.waitFor(() => expect(motionPermission).toHaveBeenCalledTimes(1));
    stick.dispatchEvent(new Event("touchend"));

    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it("asks again when a request fails without user activation", async () => {
    media.finePointer = false;
    const requestPermission = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("No activation", "NotAllowedError"))
      .mockResolvedValue("granted");
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission });
    const { container } = render(<PhysicsLetters text="AB" tilt />);
    const stick = container.firstElementChild!;

    stick.dispatchEvent(new Event("touchend"));
    await vi.waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(1));
    stick.dispatchEvent(new Event("touchend"));

    await vi.waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(2));
  });
});

describe("PhysicsLetters entrance", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects();
  });
  afterEach(() => {
    rects.mockRestore();
    markCovered();
    vi.restoreAllMocks();
  });

  const entrance = { delay: 0, stagger: 0 };

  it("holds the letters just above the container while the page is covered", () => {
    const add = vi.spyOn(Matter.Composite, "add");
    const { container } = render(<PhysicsLetters text="AB" shape="box" entrance={entrance} />);
    gsap.ticker.tick();

    letters(container).forEach((span) => {
      // Fully above the top edge (bottom at or over it), at a random height.
      const y = Number(span.style.transform.match(/^translate3d\([-\d.]+px, ([-\d.]+)px/)?.[1]);
      expect(y).toBeLessThanOrEqual(-100);
    });
    const added = add.mock.calls.flatMap(([, objects]) => (Array.isArray(objects) ? objects : [objects]));
    expect(added.filter((object) => object.type === "body" && !(object as Matter.Body).isStatic)).toHaveLength(0);
  });

  it("drops every letter into the world once the page is uncovered", () => {
    const add = vi.spyOn(Matter.Composite, "add");
    render(<PhysicsLetters text="AB" shape="box" entrance={entrance} />);

    markRevealed();
    gsap.ticker.tick();

    const dropped = add.mock.calls
      .map(([, object]) => object)
      .filter((object) => !Array.isArray(object) && object.type === "body" && !(object as Matter.Body).isStatic);
    expect(dropped).toHaveLength(2);
  });

  it("stops waiting for the reveal on unmount", () => {
    const add = vi.spyOn(Matter.Composite, "add");
    const { unmount } = render(<PhysicsLetters text="AB" shape="box" entrance={entrance} />);
    unmount();
    add.mockClear();

    markRevealed();
    gsap.ticker.tick();

    expect(add).not.toHaveBeenCalled();
  });
});

describe("PhysicsLetters flipped letter", () => {
  let rects: ReturnType<typeof mockElementRects>;
  beforeEach(() => {
    rects = mockElementRects();
  });
  afterEach(() => rects.mockRestore());

  it("marks only the flipped letter", () => {
    const { container } = render(<PhysicsLetters text="ABC" flipped={1} />);
    expect(letters(container).map((span) => span.hasAttribute("data-flipped"))).toEqual([false, true, false]);
  });

  it("starts the flipped letter's body half a turn round, so it rests upside down", () => {
    const { container } = render(<PhysicsLetters text="AB" shape="box" flipped={1} />);
    const [plain, flipped] = letters(container).map((span) =>
      Number(span.style.transform.match(/rotate\(([-\d.e]+)rad\)/)?.[1]),
    );
    expect(plain).toBeCloseTo(0, 1);
    expect(flipped).toBeCloseTo(Math.PI, 1);
  });
});
