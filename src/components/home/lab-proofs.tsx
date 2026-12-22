import { LivePreview } from "@/components/lab/live-preview";
import { TransitionLink } from "@/components/transition/transition-link";
import { cn } from "@/lib/cn";
import { getEffect } from "@/lab/registry";
import { ProofSheet } from "./proof-sheet";

// Effects the visitor doesn't already meet on this page (sorts, spotlight, ascii portrait, ink trail, curtain), one per technique.
const PROOFS = [
  { slug: "liquid-gradient", place: "md:col-span-7" },
  { slug: "velocity-marquee", place: "md:col-span-4 md:col-start-9 md:mt-48" },
  { slug: "image-trail", place: "md:col-span-5 md:col-start-6 md:mt-24" },
].map(({ slug, place }) => ({ effect: getEffect(slug)!, place }));

export function LabProofs() {
  return (
    <section aria-labelledby="lab-title" className="px-5 pt-20 pb-28 md:px-10 md:pt-28 md:pb-40">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2
          id="lab-title"
          className="font-condensed text-[clamp(3rem,8vw,7.5rem)] leading-[0.85] font-extrabold uppercase"
        >
          Lab
        </h2>
        <p className="max-w-[34ch] text-xl leading-snug text-lead">
          The site is the proof: every effect on it is built from scratch and runs live in the lab.{" "}
          <TransitionLink
            href="/lab"
            transitionLabel="Lab"
            className="text-paper underline decoration-2 underline-offset-[0.3em] hover:text-stock"
          >
            See all effects
          </TransitionLink>
        </p>
      </div>
      <ul className="mt-14 grid gap-16 md:mt-20 md:grid-cols-12 md:gap-x-10 md:gap-y-0">
        {PROOFS.map(({ effect, place }) => (
          <li key={effect.slug} className={cn(place)}>
            {/* The preview stays outside the link: pressing and dragging in it is part of the effect. */}
            <ProofSheet variant="frame">
              <LivePreview slug={effect.slug} className="aspect-[4/3]" />
            </ProofSheet>
            <h3 className="mt-8 text-2xl font-bold md:mt-12 md:text-3xl">
              <TransitionLink href={`/lab/${effect.slug}`} transitionLabel="Lab" className="hover:text-stock">
                {effect.title}
              </TransitionLink>
            </h3>
            <p className="mt-1 max-w-[36ch] text-lg text-lead">{effect.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
