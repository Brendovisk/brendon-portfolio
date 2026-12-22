import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EMAIL, mailto, site } from "@/content/site";
import { SiteFooter } from "./site-footer";

describe("SiteFooter", () => {
  it("repeats the email as the closing action", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("heading", { name: "Let’s talk" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: EMAIL })).toHaveAttribute("href", mailto);
  });

  it("links to the resume, LinkedIn and GitHub", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("href", site.resume);
    expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", site.linkedin);
    expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", site.github);
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute("target", "_blank");
  });

  it("lists the whole stack as the physics pile", () => {
    render(<SiteFooter />);
    const items = within(screen.getByRole("list", { name: "Stack" })).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(site.stack);
  });
});
