import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { media } from "@/test/media";
import { TransitionProvider, labelFromHref, useTransitionRouter } from "./transition-provider";

const router = vi.hoisted(() => ({ push: vi.fn(), prefetch: vi.fn(), pathname: "/" }));
const lenis = vi.hoisted(() => ({ stop: vi.fn(), start: vi.fn(), scrollTo: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: router.push, prefetch: router.prefetch }),
  usePathname: () => router.pathname,
}));
vi.mock("lenis/react", () => ({ useLenis: () => lenis }));

const renderProvider = () => {
  const hook = renderHook(() => useTransitionRouter(), { wrapper: TransitionProvider });
  return { ...hook, navigate: (href: string, label?: string) => hook.result.current.navigate(href, label) };
};

const loader = () => document.querySelector<HTMLElement>("[data-loader]")!;
const introDone = () => waitFor(() => expect(lenis.start).toHaveBeenCalled());

beforeAll(() => {
  gsap.globalTimeline.timeScale(50);
});
afterAll(() => {
  gsap.globalTimeline.timeScale(1);
});
beforeEach(() => {
  router.push.mockClear();
  router.prefetch.mockClear();
  router.pathname = "/";
  Object.values(lenis).forEach((fn) => fn.mockClear());
});

describe("labelFromHref", () => {
  it("uses the last path segment", () => {
    expect(labelFromHref("/work/paper-land")).toBe("paper land");
  });

  it("ignores query strings and hashes", () => {
    expect(labelFromHref("/lab?x=1#top")).toBe("lab");
  });

  it("calls the root Home", () => {
    expect(labelFromHref("/")).toBe("Home");
  });
});

describe("TransitionProvider", () => {
  it("renders the page with a decorative loader on top", () => {
    render(
      <TransitionProvider>
        <p>page</p>
      </TransitionProvider>,
    );
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(loader()).toHaveAttribute("aria-hidden", "true");
    expect(loader()).toHaveTextContent("000");
  });

  it("prints the loader on grained stock, like the proof sheets", () => {
    render(
      <TransitionProvider>
        <p>page</p>
      </TransitionProvider>,
    );
    expect(loader()).toHaveClass("on-stock", "isolate");
    expect(loader().querySelector("[data-grain]")).not.toBeNull();
  });

  it("locks scrolling during the intro, then counts to 100 and lifts the loader", async () => {
    renderProvider();
    expect(lenis.stop).toHaveBeenCalled();

    await introDone();
    expect(loader()).toHaveTextContent("100");
    expect(gsap.getProperty(loader(), "yPercent")).toBe(-100);
  });

  it("fades the loader instead of sliding it with reduced motion", async () => {
    media.reducedMotion = true;
    renderProvider();

    await introDone();
    expect(gsap.getProperty(loader(), "autoAlpha")).toBe(0);
    expect(gsap.getProperty(loader(), "yPercent")).toBe(0);
  });

  it("ignores navigation while the intro is still running", () => {
    const { navigate } = renderProvider();
    expect(navigate("/lab")).toBe(true);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("lets same-page links navigate normally", async () => {
    const { navigate } = renderProvider();
    await introDone();
    expect(navigate("/#contact")).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("covers the page, pushes the route, then reveals the new page", async () => {
    const { rerender, navigate } = renderProvider();
    await introDone();
    lenis.start.mockClear();

    act(() => {
      expect(navigate("/lab", "Motion lab")).toBe(true);
    });
    expect(loader()).toHaveTextContent("Motion lab");
    expect(router.prefetch).toHaveBeenCalledWith("/lab");
    expect(router.push).not.toHaveBeenCalled();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/lab", { scroll: false }));
    expect(lenis.scrollTo).toHaveBeenCalledWith(0, { immediate: true, force: true });
    expect(gsap.getProperty(loader(), "yPercent")).toBe(0);

    router.pathname = "/lab";
    rerender();

    await waitFor(() => expect(lenis.start).toHaveBeenCalled());
    expect(gsap.getProperty(loader(), "yPercent")).toBe(-100);
  });
});

describe("useTransitionRouter", () => {
  it("throws outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useTransitionRouter())).toThrow(/TransitionProvider/);
  });
});
