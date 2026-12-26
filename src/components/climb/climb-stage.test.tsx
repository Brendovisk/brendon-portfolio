import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { media } from "@/test/media";
import type { ClimberPose } from "./climber-3d";
import ClimbStage from "./climb-stage";

const lenis = { lock: vi.fn(), unlock: vi.fn() };
vi.mock("lenis/react", () => ({ useLenis: () => lenis }));
// jsdom has no WebGL; the 3D climber has tests of its own. This one loads, or not, or fails, as told.
const climber = { loads: true, fails: false };
let drawn: { readonly current: ClimberPose } | null = null;
function FakeClimber({
  pose,
  onRender,
}: {
  pose: { readonly current: ClimberPose };
  onRender: (render: (() => void) | null) => void;
}) {
  if (climber.fails) throw new Error("no WebGL");
  useEffect(() => {
    drawn = pose;
    if (!climber.loads) return;
    onRender(() => {});
    return () => onRender(null);
  }, [pose, onRender]);
  return null;
}
vi.mock("./climber-3d", () => ({ default: FakeClimber }));

// The game loop runs a frame only when a test steps it, on a page jsdom lays out as nothing.
let frames: FrameRequestCallback[] = [];
const frame = (at: number) => act(() => frames.splice(0).forEach((callback) => callback(at)));

beforeEach(() => {
  frames = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => frames.push(callback));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  const ctx = new Proxy({}, { get: () => () => {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ctx as never);
  vi.spyOn(gsap.ticker, "sleep");
  vi.spyOn(gsap.ticker, "wake");
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance"] });
});

// The climber's module loads in a microtask; the page settles on a timer.
const settle = async () => {
  await act(async () => {});
  act(() => vi.advanceTimersByTime(2000));
};

afterEach(() => {
  climber.loads = true;
  climber.fails = false;
  vi.useRealTimers();
  vi.restoreAllMocks();
  lenis.lock.mockClear();
  lenis.unlock.mockClear();
  document.documentElement.style.overflow = "";
});

describe("ClimbStage", () => {
  it("shows the height, the time and the hammer to grab once the climber is out of the jar", async () => {
    render(<ClimbStage onQuit={() => {}} />);
    expect(screen.getByRole("img", { name: /Climb the page/ })).toBeInTheDocument();
    const hud = screen.getByRole("group", { name: "Climb the page" });
    await settle();
    const began = performance.now();
    frame(began + 100);
    expect(hud).not.toHaveTextContent("Height");
    expect(screen.queryByRole("button", { name: "Grab the hammer" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quit" })).toBeInTheDocument();
    frame(began + 3000);
    expect(hud).toHaveTextContent("Height 0%");
    expect(hud).toHaveTextContent("Time 0:00");
    expect(screen.getByRole("button", { name: "Grab the hammer" })).toBeInTheDocument();
  });

  it("locks the page's scroll and freezes its animations while playing, and gives both back after", async () => {
    const { unmount } = render(<ClimbStage onQuit={() => {}} />);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(lenis.lock).toHaveBeenCalled();
    expect(gsap.ticker.sleep).not.toHaveBeenCalled();
    await settle();
    expect(gsap.ticker.sleep).toHaveBeenCalled();
    unmount();
    expect(document.documentElement.style.overflow).toBe("");
    expect(lenis.unlock).toHaveBeenCalled();
    expect(gsap.ticker.wake).toHaveBeenCalled();
  });

  it("tells the site the page widened, as the scrollbar goes and comes back, and sets the page up", async () => {
    const resized = vi.fn();
    window.addEventListener("resize", resized);
    const { unmount } = render(<ClimbStage onQuit={() => {}} />);
    expect(resized).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Getting the climber ready…")).toBeInTheDocument();
    await settle();
    expect(screen.queryByText("Getting the climber ready…")).not.toBeInTheDocument();
    unmount();
    expect(resized).toHaveBeenCalledTimes(2);
    window.removeEventListener("resize", resized);
  });

  it("waits for the 3D climber before it starts: there's no other climber to show", async () => {
    climber.loads = false;
    render(<ClimbStage onQuit={() => {}} />);
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent("Getting the climber ready…");
    expect(gsap.ticker.sleep).not.toHaveBeenCalled();
  });

  it("says so, and still lets the visitor quit, when the climber can't be drawn", async () => {
    climber.fails = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onQuit = vi.fn();
    render(<ClimbStage onQuit={onQuit} />);
    await settle();
    expect(screen.getByText("The climber can’t be drawn in this browser.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Quit" }));
    expect(onQuit).toHaveBeenCalled();
  });

  it("only shows its wait once it's a slow one", async () => {
    climber.loads = false;
    render(<ClimbStage onQuit={() => {}} />);
    await act(async () => {});
    expect(screen.getByRole("status")).toHaveClass("sr-only");
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole("status")).not.toHaveClass("sr-only");
  });

  it("drops the jar in and brings the climber out of it before the game starts", async () => {
    render(<ClimbStage onQuit={() => {}} />);
    await settle();
    const began = performance.now();
    frame(began + 100);
    const falling = drawn!.current!;
    expect(falling.entrance!.sink).toBeGreaterThan(0);
    frame(began + 400);
    expect(drawn!.current!.pot.y).toBeGreaterThan(falling.pot.y);
    frame(began + 3000);
    frame(began + 3016);
    expect(drawn!.current!.entrance).toBeUndefined();
  });

  it("starts at once with reduced motion", async () => {
    media.reducedMotion = true;
    render(<ClimbStage onQuit={() => {}} />);
    await settle();
    frame(performance.now() + 16);
    expect(drawn!.current!.entrance).toBeUndefined();
    expect(screen.getByRole("group", { name: "Climb the page" })).toHaveTextContent(/Height/);
  });

  it("offers to grab the hammer until the mouse is locked to it", async () => {
    media.reducedMotion = true;
    render(<ClimbStage onQuit={() => {}} />);
    await settle();
    const canvas = screen.getByRole("img", { name: /Climb the page/ });
    expect(screen.getByRole("button", { name: "Grab the hammer" })).toBeInTheDocument();
    Object.defineProperty(document, "pointerLockElement", { configurable: true, get: () => canvas });
    act(() => document.dispatchEvent(new Event("pointerlockchange")));
    expect(screen.queryByRole("button", { name: "Grab the hammer" })).not.toBeInTheDocument();
    Reflect.deleteProperty(document, "pointerLockElement");
  });

  it("quits", () => {
    const onQuit = vi.fn();
    render(<ClimbStage onQuit={onQuit} />);
    fireEvent.click(screen.getByRole("button", { name: "Quit" }));
    expect(onQuit).toHaveBeenCalled();
  });
});
