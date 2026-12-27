import { TransitionLink } from "@/components/transition/transition-link";
import { mailto, site } from "@/content/site";
import { cn } from "@/lib/cn";

const link = "underline-offset-[0.3em] decoration-2 hover:underline";

export function SiteHeader() {
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 px-5 pt-5 text-base md:px-10 md:pt-8 md:text-lg">
      <TransitionLink href="/" transitionLabel="Home" className="font-semibold whitespace-nowrap">
        {site.name}
      </TransitionLink>
      <nav aria-label="Primary" className="flex gap-4 md:gap-10">
        <TransitionLink href="/lab" transitionLabel="Lab" className={link}>
          Lab
        </TransitionLink>
        <TransitionLink href="/blog" transitionLabel="Blog" className={link}>
          Blog
        </TransitionLink>
        <a href={site.resume} target="_blank" rel="noopener" className={cn(link, "text-stock")}>
          Resume
        </a>
        <a href={mailto} className={cn(link, "hidden text-stock md:inline")}>
          Email
        </a>
      </nav>
    </header>
  );
}
