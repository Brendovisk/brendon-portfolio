import { Grain } from "@/components/home/proof-sheet";
import { SpotlightReveal } from "@/components/motion/spotlight-reveal";
import { site } from "@/content/site";

export function Testimonials() {
  return (
    <section aria-labelledby="words-title" className="relative isolate on-stock">
      <SpotlightReveal
        className="px-5 py-24 md:px-10 md:py-36"
        revealClassName="bg-ink text-stock"
        reveal={<Words lens />}
      >
        <Words />
      </SpotlightReveal>
      <Grain />
    </section>
  );
}

function Words({ lens = false }: { lens?: boolean }) {
  const { recommendation: lead } = site;
  return (
    <>
      <h2
        id={lens ? undefined : "words-title"}
        className="font-condensed text-[clamp(3rem,8vw,7.5rem)] leading-[0.85] font-extrabold uppercase"
      >
        Selected words
      </h2>
      <figure className="mt-12 border-t-2 border-current pt-6 md:mt-20">
        <blockquote>
          <div className="grid gap-6 md:grid-cols-3 md:gap-12">
            {lead.quote.map((paragraph, i) => (
              <p key={paragraph} className="max-w-[36ch] text-xl leading-snug">
                {i === 0 && "“"}
                {paragraph}
              </p>
            ))}
          </div>
          <p className="mt-10 max-w-[22ch] text-[clamp(2rem,4.6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.02em] text-balance md:mt-14">
            {lead.closing}”
          </p>
        </blockquote>
        <figcaption className="mt-6 text-lg">
          <span className="font-bold">{lead.name}</span>
          <span className="block">{lead.title}</span>
        </figcaption>
      </figure>
      <div className="mt-14 grid gap-14 md:mt-20 md:grid-cols-2 md:gap-12">
        {site.testimonials.map((t) => (
          <figure key={t.name} className="border-t-2 border-current pt-6">
            <blockquote className="text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.1] font-semibold tracking-[-0.01em] text-balance">
              “{t.quote}”
            </blockquote>
            <figcaption className="mt-6 text-lg">
              <span className="font-bold">{t.name}</span>
              <span className="block">{t.title}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
