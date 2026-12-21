import "@/test/transition-link-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mailto } from "@/content/site";
import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  it("shows the name and a primary nav with Lab, Experience and Email", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Brendon Franco" })).toHaveAttribute("href", "/");

    const nav = within(screen.getByRole("navigation", { name: "Primary" }));
    expect(nav.getByRole("link", { name: "Lab" })).toHaveAttribute("href", "/lab");
    expect(nav.getByRole("link", { name: "Experience" })).toHaveAttribute("href", "/#experience");
    expect(nav.getByRole("link", { name: "Email" })).toHaveAttribute("href", mailto);
  });
});
