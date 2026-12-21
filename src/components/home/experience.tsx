import { SpotlightReveal } from "@/components/motion/spotlight-reveal";
import { site } from "@/content/site";
import { ProofSheet } from "./proof-sheet";

export function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="px-5 py-20 md:px-10 md:py-28">
      <ProofSheet>
        <SpotlightReveal
          className="px-5 pt-10 pb-6 md:px-12 md:pt-14 md:pb-10"
          revealClassName="bg-ink text-stock"
          reveal={<ExperienceCopy lens />}
        >
          <ExperienceCopy />
        </SpotlightReveal>
      </ProofSheet>
    </section>
  );
}

function ExperienceCopy({ lens = false }: { lens?: boolean }) {
  return (
    <>
      <h2
        id={lens ? undefined : "experience-title"}
        className="font-condensed text-[clamp(3rem,10vw,9.5rem)] leading-[0.82] font-extrabold uppercase"
      >
        Experience
      </h2>
      <ol className="mt-10 md:mt-14">
        {site.experience.map((job) => (
          <li
            key={`${job.company}-${job.period}`}
            className="grid gap-3 border-t-2 border-current py-8 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)] md:gap-10 md:py-10"
          >
            <h3 className="text-[clamp(1.75rem,3.2vw,2.75rem)] leading-none font-bold tracking-[-0.01em]">
              {job.role}
              <span className="mt-1 block font-condensed font-extrabold uppercase">{job.company}</span>
            </h3>
            <p className="max-w-[46ch] text-lg leading-snug">{job.summary}</p>
            <p className="text-lg md:text-right">
              <span className="block font-semibold">{job.period}</span>
              <span className="block">{job.place}</span>
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}
