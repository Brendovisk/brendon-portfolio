import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setPortraitPreview } from "@/lib/portrait-preview";
import { SeasonalPortrait } from "./seasonal-portrait";

afterEach(() => {
  vi.useRealTimers();
  setPortraitPreview(null);
});

const image = () => screen.getByRole("img", { name: "Portrait of Brendon Franco" });

describe("SeasonalPortrait", () => {
  it("shows the everyday portrait with no tag out of season", () => {
    vi.useFakeTimers({ now: new Date(2026, 6, 10), toFake: ["Date"] });
    render(<SeasonalPortrait />);
    expect(image().getAttribute("src")).toContain("default.png");
    expect(screen.queryByText("Christmas edition")).not.toBeInTheDocument();
  });

  it("dresses up for Christmas and tags the edition", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 24), toFake: ["Date"] });
    render(<SeasonalPortrait />);
    expect(image().getAttribute("src")).toContain("christmas.png");
    const tag = screen.getByText("Christmas edition");
    expect(tag.tagName).toBe("FIGCAPTION");
    expect(tag.closest("figure")).toContainElement(image());
    expect(tag).toHaveClass("isolate", "bg-stock");
    expect(tag.querySelector("[data-grain]")).toHaveAttribute("aria-hidden", "true");
    expect(tag).toHaveTextContent(/^Christmas edition$/);
  });

  it("switches when a preview is set", () => {
    vi.useFakeTimers({ now: new Date(2026, 6, 10), toFake: ["Date"] });
    render(<SeasonalPortrait />);
    act(() => setPortraitPreview("christmas"));
    expect(screen.getByText("Christmas edition")).toBeInTheDocument();
  });
});
