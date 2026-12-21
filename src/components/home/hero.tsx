import { PhysicsLetters } from "@/components/motion/physics-letters";
import { EMAIL, mailto, site } from "@/content/site";
import { Arrow } from "./arrow";
import { ProofSheet } from "./proof-sheet";
import { StickHint } from "./stick-hint";

const SORT = [
  "relative mr-[0.1em] flex h-[0.98em] w-[0.72em] flex-none items-center justify-center bg-metal pb-[0.04em] last:mr-0 md:w-auto md:flex-1",
  // A dark edge keeps neighbouring sorts from merging into one slab when they touch.
  "shadow-[inset_0_0_0_2px_var(--ink)] md:shadow-[inset_0_0_0_3px_var(--ink)]",
  "font-condensed leading-none font-extrabold text-lead",
  "after:absolute after:inset-x-0 after:bottom-[6%] after:h-[0.03em] after:bg-ink/70",
  "motion-reduce:data-loose:-translate-y-[18%] motion-reduce:data-loose:-rotate-[7deg]",
].join(" ");

export function Hero() {
  return (
    <section
      aria-labelledby="hero-name"
      className="flex flex-col gap-8 px-5 pt-6 pb-8 md:min-h-[calc(100dvh-4rem)] md:gap-12 md:px-10 md:pt-10 md:pb-12"
    >
      <div
        aria-hidden
        className="relative border-b-[10px] border-l-[10px] border-lead md:border-b-[14px] md:border-l-[14px]"
      >
        <StickHint className="absolute top-1.5 right-1 z-10 md:top-5 md:right-2" />
        <PhysicsLetters
          text="BRENDON"
          shape="box"
          loose={2}
          shake
          tilt
          className="h-[2.3em] px-[0.1em] text-[clamp(3.1rem,12.6vw,11.5rem)] md:h-[1.6em]"
          letterClassName={SORT}
        />
      </div>

      <ProofSheet className="grid flex-1 gap-8 p-5 md:grid-cols-[1fr_minmax(18rem,26rem)] md:gap-12 md:p-10">
        <h1
          id="hero-name"
          className="self-end font-condensed text-[clamp(4rem,12vw,12rem)] leading-[0.82] font-extrabold tracking-[-0.02em] uppercase"
        >
          <span className="sr-only">{site.name},</span> Frontend <br />
          Engineer
        </h1>
        <div className="flex flex-col justify-between gap-8">
          <p className="text-2xl leading-tight font-semibold text-balance md:text-[2rem]">{site.pitch}</p>
          <p className="text-lg leading-snug">{site.experienceLine}</p>
          <a
            href={mailto}
            className="inline-flex items-center gap-3 self-start border-b-[3px] border-current text-2xl font-bold hover:border-transparent md:text-3xl"
          >
            Email Brendon
            <Arrow />
            <span className="sr-only"> ({EMAIL})</span>
          </a>
        </div>
      </ProofSheet>
    </section>
  );
}
