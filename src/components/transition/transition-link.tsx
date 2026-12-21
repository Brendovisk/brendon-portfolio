"use client";

import Link from "next/link";
import { useTransitionRouter } from "./transition-provider";

type Props = Omit<React.ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
  /** Shown on the transition curtain; defaults to the last path segment. */
  transitionLabel?: string;
};

export function TransitionLink({ href, transitionLabel, children, ...props }: Props) {
  const { navigate } = useTransitionRouter();

  return (
    <Link
      href={href}
      onNavigate={(e) => {
        if (navigate(href, transitionLabel)) e.preventDefault();
      }}
      {...props}
    >
      {children}
    </Link>
  );
}
