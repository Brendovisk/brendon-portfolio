import { PhysicsLetters } from "@/components/motion/physics-letters";
import { SpotlightReveal } from "@/components/motion/spotlight-reveal";
import { EMAIL, mailto, site } from "@/content/site";
import { cn } from "@/lib/cn";
import { Arrow } from "./arrow";
import { ProofSheet } from "./proof-sheet";
import { StickHint } from "./stick-hint";

const LETTER = [
  "mr-[0.06em] font-condensed leading-none font-extrabold text-paper last:mr-0",
  // Trim the line box to the caps so each body is the letter's own size and rests on its baseline.
  "[text-box:trim-both_cap_alphabetic]",
  // Physics turns the flipped letter through its body; without motion, CSS does.
  "motion-reduce:data-flipped:rotate-180",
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
          // The name is set in front of the visitor as the loader or curtain lifts.
          entrance={{ delay: 0, stagger: 0.1 }}
          flipped={2}
          shake
          tilt
          className="h-[1.55em] px-[0.05em] text-[19vw] md:h-[1.02em] md:text-[min(21vw,25rem)]"
          letterClassName={LETTER}
        />
      </div>

      <ProofSheet className="flex flex-1 flex-col">
        <SpotlightReveal
          className="grid flex-1 gap-8 p-5 md:grid-cols-[1fr_minmax(18rem,26rem)] md:gap-12 md:p-10"
          revealClassName="bg-ink text-stock"
          reveal={<HeroCopy lens />}
        >
          <HeroCopy />
        </SpotlightReveal>
      </ProofSheet>
    </section>
  );
}

function HeroCopy({ lens = false }: { lens?: boolean }) {
  return (
    <>
      <h1
        id={lens ? undefined : "hero-name"}
        className="self-end font-condensed text-[clamp(4rem,12vw,12rem)] leading-[0.82] font-extrabold tracking-[-0.02em] uppercase"
      >
        {!lens && <span className="sr-only">{site.name},</span>} Frontend <br />
        Engineer
      </h1>
      <div className="flex flex-col justify-between gap-8">
        <p className="text-2xl leading-tight font-semibold text-balance md:text-[2rem]">{site.pitch}</p>
        <p className="text-lg leading-snug">{site.experienceLine}</p>
        <a
          href={lens ? undefined : mailto}
          className={cn(
            "inline-flex items-center gap-3 self-start border-b-[3px] border-current text-2xl font-bold md:text-3xl",
            // Keyed to the real link's hover, so the copy in the lens drops its underline with it.
            "[[data-spotlight]:has(a[href]:hover)_&]:border-transparent",
          )}
        >
          Email Brendon
          <Arrow />
          {!lens && <span className="sr-only"> ({EMAIL})</span>}
        </a>
      </div>
    </>
  );
}
