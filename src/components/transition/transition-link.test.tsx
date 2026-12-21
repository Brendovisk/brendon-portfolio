import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TransitionLink } from "./transition-link";

const navigate = vi.hoisted(() => vi.fn());
const defaultNavigation = vi.hoisted(() => vi.fn());

vi.mock("./transition-provider", () => ({ useTransitionRouter: () => ({ navigate }) }));

// Mirrors next/link's contract: onNavigate runs on client navigation and can cancel it.
vi.mock("next/link", () => ({
  default: ({
    href,
    onNavigate,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { onNavigate?: (e: { preventDefault(): void }) => void }) => (
    <a
      href={href}
      {...props}
      onClick={(e) => {
        e.preventDefault();
        let cancelled = false;
        onNavigate?.({ preventDefault: () => (cancelled = true) });
        if (!cancelled) defaultNavigation(href);
      }}
    >
      {children}
    </a>
  ),
}));

beforeEach(() => {
  navigate.mockReset();
  defaultNavigation.mockReset();
});

describe("TransitionLink", () => {
  it("renders a normal link with its props", () => {
    render(
      <TransitionLink href="/lab" className="nav">
        Lab
      </TransitionLink>,
    );
    const link = screen.getByRole("link", { name: "Lab" });
    expect(link).toHaveAttribute("href", "/lab");
    expect(link).toHaveClass("nav");
  });

  it("hands navigation to the transition and cancels the default one", () => {
    navigate.mockReturnValue(true);
    render(
      <TransitionLink href="/lab" transitionLabel="Motion lab">
        Lab
      </TransitionLink>,
    );

    fireEvent.click(screen.getByRole("link"));

    expect(navigate).toHaveBeenCalledWith("/lab", "Motion lab");
    expect(defaultNavigation).not.toHaveBeenCalled();
  });

  it("falls back to default navigation when the transition declines", () => {
    navigate.mockReturnValue(false);
    render(<TransitionLink href="/#contact">Contact</TransitionLink>);

    fireEvent.click(screen.getByRole("link"));

    expect(defaultNavigation).toHaveBeenCalledWith("/#contact");
  });
});
