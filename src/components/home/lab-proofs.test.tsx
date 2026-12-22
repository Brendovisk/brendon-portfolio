import "@/test/transition-link-mock";
import "@/test/lab-components-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LabProofs } from "./lab-proofs";

describe("LabProofs", () => {
  it("links the intro to the whole lab and each title to its effect, with a page transition", () => {
    render(<LabProofs />);
    const links = within(screen.getByRole("region", { name: "Lab" })).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/lab",
      "/lab/liquid-gradient",
      "/lab/velocity-marquee",
      "/lab/image-trail",
    ]);
    links.forEach((link) => expect(link).toHaveAttribute("data-transition-label", "Lab"));
  });

  it("names each effect link by its title", () => {
    render(<LabProofs />);
    expect(screen.getByRole("link", { name: "Liquid gradient" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Velocity marquee" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Image trail" })).toBeInTheDocument();
  });

  it("keeps the live previews out of the links, so using an effect never navigates", () => {
    const { container } = render(<LabProofs />);
    const previews = container.querySelectorAll("[data-preview]");

    expect(previews).toHaveLength(3);
    previews.forEach((preview) => expect(preview.closest("a")).toBeNull());
  });
});
