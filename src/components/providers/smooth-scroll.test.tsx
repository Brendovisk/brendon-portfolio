import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gsap } from "@/lib/gsap";
import { SmoothScroll } from "./smooth-scroll";

afterEach(() => {
  vi.restoreAllMocks();
});

const renderScroll = () =>
  render(
    <SmoothScroll>
      <p>content</p>
    </SmoothScroll>,
  );

describe("SmoothScroll", () => {
  it("renders its children", () => {
    renderScroll();
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("drives Lenis from the GSAP ticker", async () => {
    const add = vi.spyOn(gsap.ticker, "add");
    renderScroll();
    await waitFor(() => expect(add).toHaveBeenCalledWith(expect.any(Function)));
  });

  it("detaches from the ticker on unmount", async () => {
    const add = vi.spyOn(gsap.ticker, "add");
    const remove = vi.spyOn(gsap.ticker, "remove");
    const { unmount } = renderScroll();
    await waitFor(() => expect(add).toHaveBeenCalled());
    const update = add.mock.calls.at(-1)![0];

    unmount();

    expect(remove).toHaveBeenCalledWith(update);
  });
});
