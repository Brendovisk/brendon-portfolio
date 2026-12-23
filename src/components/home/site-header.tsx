import { TransitionLink } from "@/components/transition/transition-link";
import { mailto, site } from "@/content/site";
import { cn } from "@/lib/cn";

const link = "underline-offset-[0.3em] decoration-2 hover:underline";

export function SiteHeader() {
  return (
    <header className="flex items-baseline justify-between px-5 pt-5 text-base md:px-10 md:pt-8 md:text-lg">
      <TransitionLink href="/" transitionLabel="Home" className="font-semibold">
        {site.name}
      </TransitionLink>
      <nav aria-label="Primary" className="flex gap-6 md:gap-10">
        <TransitionLink href="/lab" transitionLabel="Lab" className={link}>
          Lab
        </TransitionLink>
        <a href={site.resume} target="_blank" rel="noopener" className={cn(link, "text-stock")}>
          Resume
        </a>
        <a href={mailto} className={cn(link, "text-stock")}>
          Email
        </a>
      </nav>
    </header>
  );
}
