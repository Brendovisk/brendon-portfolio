import "@/test/transition-link-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LabProofs } from "./lab-proofs";

describe("LabProofs", () => {
  it("links each proof to the lab with a page transition", () => {
    render(<LabProofs />);
    const section = screen.getByRole("region", { name: "Lab" });
    const links = within(section).getAllByRole("link");

    expect(links).toHaveLength(3);
    links.forEach((link) => {
      expect(link).toHaveAttribute("href", "/lab");
      expect(link).toHaveAttribute("data-transition-label", "Lab");
    });
  });

  it("names each link by its title, keeping the proof images decorative", () => {
    render(<LabProofs />);
    expect(screen.getByRole("link", { name: /Type you can throw/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ink cursor/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Bending images/ })).toBeInTheDocument();
    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });
});
