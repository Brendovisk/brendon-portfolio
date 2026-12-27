import { ClimbThePage } from "@/components/climb/climb-the-page";
import { PhysicsPile } from "@/components/motion/physics-pile";
import { EMAIL, mailto, site } from "@/content/site";
import { cn } from "@/lib/cn";

type Props = {
  /** Leave it off where a Stock band already closes the page. */
  rule?: boolean;
  /** Offers Climb the page; only the home page does. */
  climb?: boolean;
};

export function SiteFooter({ rule = true, climb = false }: Props) {
  return (
    <footer className={cn("px-5 pb-6 md:px-10 md:pb-10", !rule && "pt-24 md:pt-36")}>
      {rule && <div data-footer-rule aria-hidden className="h-[10px] bg-lead md:h-[14px]" />}
      <h2
        className={cn(
          "font-condensed text-[clamp(4.5rem,17vw,13rem)] leading-[0.82] font-extrabold uppercase",
          rule && "mt-8 md:mt-12",
        )}
      >
        Let’s talk
      </h2>
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-6 md:mt-12">
        <a
          href={mailto}
          className="border-b-[3px] border-stock text-[clamp(1.5rem,3.4vw,3rem)] font-bold text-stock hover:border-transparent"
        >
          {EMAIL}
        </a>
        <span className="flex gap-6 text-xl">
          <a href={site.resume} target="_blank" rel="noopener" className="underline decoration-2 hover:text-stock">
            Resume
          </a>
          <a href={site.linkedin} target="_blank" rel="noopener" className="underline decoration-2 hover:text-stock">
            LinkedIn
          </a>
          <a href={site.github} target="_blank" rel="noopener" className="underline decoration-2 hover:text-stock">
            GitHub
          </a>
        </span>
      </div>

      <PhysicsPile
        items={site.stack}
        label="Stack"
        shape="box"
        hoop
        className="mt-12 h-[34dvh] min-h-64 border-r-[10px] border-b-[10px] border-lead md:mt-24 md:border-r-[14px] md:border-b-[14px]"
        itemClassName="rounded-none border-0 bg-metal px-4 py-2 font-condensed text-[clamp(1.5rem,3vw,2.75rem)] leading-none font-extrabold text-lead uppercase"
        hoopClassName="text-[clamp(1.5rem,3vw,2.75rem)]"
      />

      <p className="mt-6 flex flex-wrap justify-between gap-x-6 gap-y-1 text-base text-lead">
        <span>© 2026 {site.name}</span>
        <span className="flex gap-6">
          {climb && <ClimbThePage />}
          <span>Set by hand in Next.js</span>
        </span>
      </p>
    </footer>
  );
}
