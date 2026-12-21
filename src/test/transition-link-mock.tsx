import { vi } from "vitest";

vi.mock("@/components/transition/transition-link", () => ({
  TransitionLink: ({
    href,
    transitionLabel,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; transitionLabel?: string }) => (
    <a href={href} data-transition-label={transitionLabel} {...props}>
      {children}
    </a>
  ),
}));
