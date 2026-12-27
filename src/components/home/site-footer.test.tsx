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

  it("opens with a lead rule hidden from assistive tech, unless told to leave it off", () => {
    const { container, unmount } = render(<SiteFooter />);
    const rule = container.querySelector("[data-footer-rule]");
    expect(rule).toHaveAttribute("aria-hidden");
    expect(container.querySelector("footer")?.firstElementChild).toBe(rule);
    unmount();
    expect(render(<SiteFooter rule={false} />).container.querySelector("[data-footer-rule]")).toBeNull();
  });

  it("links to the resume, LinkedIn and GitHub", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("href", site.resume);
    expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", site.linkedin);
    expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", site.github);
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute("target", "_blank");
  });

  it("offers the climb in the last line, before the colophon, only when asked", () => {
    const { unmount } = render(<SiteFooter />);
    expect(screen.queryByRole("button", { name: "Climb" })).toBeNull();
    unmount();
    render(<SiteFooter climb />);
    const climb = screen.getByRole("button", { name: "Climb" });
    const colophon = screen.getByText("Set by hand in Next.js");
    expect(climb.parentElement).toBe(colophon.parentElement);
    expect(climb.compareDocumentPosition(colophon)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("lists the whole stack as the physics pile", () => {
    render(<SiteFooter />);
    const items = within(screen.getByRole("list", { name: "Stack" })).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(site.stack);
  });
});
