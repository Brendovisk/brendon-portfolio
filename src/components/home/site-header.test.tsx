import "@/test/transition-link-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mailto, site } from "@/content/site";
import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  it("shows the name and a primary nav with Lab, Blog, Resume and, from md up, Email", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Brendon Franco" })).toHaveAttribute("href", "/");

    const nav = within(screen.getByRole("navigation", { name: "Primary" }));
    expect(nav.getByRole("link", { name: "Lab" })).toHaveAttribute("href", "/lab");
    expect(nav.getByRole("link", { name: "Blog" })).toHaveAttribute("href", "/blog");
    expect(nav.getByRole("link", { name: "Resume" })).toHaveAttribute("href", site.resume);
    expect(nav.getByRole("link", { name: "Resume" })).toHaveAttribute("target", "_blank");
    expect(nav.getByRole("link", { name: "Email" })).toHaveAttribute("href", mailto);
    expect(nav.getByRole("link", { name: "Email" })).toHaveClass("hidden", "md:inline");
  });
});
