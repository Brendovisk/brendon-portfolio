import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { site } from "@/content/site";
import { Statement } from "./statement";

// Next imports images with their size; Vitest imports a bare URL.
vi.mock("@/assets/portrait.png", () => ({ default: { src: "/portrait.png", width: 983, height: 1200 } }));

describe("Statement", () => {
  it("renders every about paragraph in order", () => {
    render(<Statement />);
    const section = screen.getByRole("region", { name: "About" });
    const paragraphs = Array.from(section.querySelectorAll("p")).map((p) => p.textContent);
    expect(paragraphs).toEqual(site.about);
  });

  it("sets Brendon's portrait beside the statement, with alt text", () => {
    render(<Statement />);
    const section = screen.getByRole("region", { name: "About" });
    expect(within(section).getByRole("img", { name: `Portrait of ${site.name}` })).toBeInTheDocument();
  });
});
