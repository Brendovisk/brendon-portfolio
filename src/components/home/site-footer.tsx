import { ClimbThePage } from "@/components/climb/climb-the-page";
import { PhysicsPile } from "@/components/motion/physics-pile";
import { EMAIL, mailto, site } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="px-5 pt-24 pb-6 md:px-10 md:pt-36 md:pb-10">
      <h2 className="font-condensed text-[clamp(4.5rem,17vw,13rem)] leading-[0.82] font-extrabold uppercase">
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
          <ClimbThePage />
          <span>Set by hand in Next.js</span>
        </span>
      </p>
    </footer>
  );
}
